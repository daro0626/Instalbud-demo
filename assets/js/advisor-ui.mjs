import { examples, respond, containsPersonalData, basketSummary, basketRecap } from './advisor-engine.mjs?v=2.3';
import { pln } from './planner-engine.mjs?v=2.3';
import { demoProducts, demoColors } from './demo-stock.mjs?v=2.3';
import { material, purchaseLabel, priceUnit, needLabel } from './material-labels.mjs?v=2.3';

const variant=document.body.className.match(/\bv-([a-e])\b/)?.[1];
const header=document.querySelector('.hd-act');
if (variant && header && typeof HTMLDialogElement!=='undefined') mount();

function mount(){
  const pages=new URL(`../../${variant}/`,import.meta.url);
  const fragment=document.createElement('template');
  fragment.innerHTML=`
    <button class="advisor-launch" type="button" aria-haspopup="dialog" aria-controls="ib-advisor" aria-label="Otwórz Doradcę INSTALBUD">
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3v-3H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.5 10h9m-9 3.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      <span>Doradca INSTALBUD</span>
    </button>
    <dialog class="advisor-dialog advisor-chat" id="ib-advisor" aria-labelledby="ib-advisor-title" aria-describedby="ib-advisor-mode">
      <header class="advisor-head">
        <div><h2 id="ib-advisor-title">Doradca INSTALBUD</h2><p id="ib-advisor-mode">Tryb demonstracyjny • symulowane ceny, dostępność i terminy</p></div>
        <div class="advisor-actions"><button type="button" data-advisor-reset>Nowa rozmowa</button><button type="button" data-advisor-min aria-label="Zminimalizuj rozmowę" title="Zminimalizuj">−</button></div>
      </header>
      <div class="advisor-transcript" role="log" aria-label="Rozmowa" aria-relevant="additions text" tabindex="0"></div>
      <div class="advisor-compose">
        <div class="advisor-suggestions" aria-label="Podpowiedzi"></div>
        <form class="advisor-input" autocomplete="off">
          <label class="sr" for="ib-advisor-text">Materiał, wymiary lub pytanie</label><input id="ib-advisor-text" type="text" maxlength="220" placeholder="Np. farba do salonu, 20 litrów" required autocomplete="off">
          <button type="submit">Wyślij</button>
        </form>
        <p>Wpisuj tylko informacje o materiale i wymiarach.</p>
      </div>
    </dialog>
    <dialog class="advisor-dialog advisor-basket" aria-labelledby="ib-basket-title" aria-describedby="ib-basket-mode">
      <header class="advisor-head">
        <div><h2 id="ib-basket-title">Koszyk demonstracyjny</h2><p id="ib-basket-mode">Symulowane zakupy • ceny brutto w PLN</p></div>
        <button type="button" data-basket-close aria-label="Wróć do rozmowy" title="Wróć do rozmowy">Zamknij</button>
      </header>
      <div class="advisor-basket-content">
        <p class="advisor-empty" hidden>Lista jest pusta. Wróć do rozmowy, aby wybrać materiały.</p>
        <ul class="advisor-items" aria-label="Materiały w koszyku"></ul>
        <fieldset class="advisor-extras" hidden><legend>Dodatki opcjonalne</legend><div class="advisor-extra-rows"></div></fieldset>
        <fieldset class="advisor-method"><legend>Odbiór lub dostawa</legend>
          <label><input type="radio" name="ib-method" value="pickup"> Odbiór</label>
          <label><input type="radio" name="ib-method" value="delivery"> Dostawa</label>
        </fieldset>
        <p class="advisor-terms"></p>
        <textarea class="advisor-copy-fallback" readonly aria-label="Podsumowanie do skopiowania" hidden></textarea>
      </div>
      <footer class="advisor-basket-footer">
        <div><span class="advisor-total-label">Razem materiały</span><strong class="advisor-total" role="status"></strong></div>
        <button type="button" data-basket-copy>Kopiuj podsumowanie</button>
        <p class="advisor-copy-status" role="status"></p>
      </footer>
    </dialog>`;
  const [launcher,chat,basket]=fragment.content.children;
  const compact=matchMedia('(max-width:900px)');
  const placeLauncher=()=>compact.matches?header.prepend(launcher):header.closest('header').after(launcher);
  placeLauncher();
  compact.addEventListener('change',placeLauncher);
  document.body.append(chat,basket);

  const log=chat.querySelector('.advisor-transcript');
  const suggestions=chat.querySelector('.advisor-suggestions');
  const form=chat.querySelector('form');
  const input=form.elements[0];
  const send=form.querySelector('button');
  const minimize=chat.querySelector('[data-advisor-min]');
  const method=basket.querySelector('.advisor-method');
  const itemList=basket.querySelector('.advisor-items');
  const extraList=basket.querySelector('.advisor-extra-rows');
  const extraField=basket.querySelector('.advisor-extras');
  const copy=basket.querySelector('[data-basket-copy]');
  const fallback=basket.querySelector('.advisor-copy-fallback');
  const copyStatus=basket.querySelector('.advisor-copy-status');
  const viewport=window.visualViewport;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const savedCarts=new WeakMap();
  let state, pending, cart, cartTrigger;

  function viewportSize(){
    const height=viewport?.height??innerHeight;
    for(const dialog of [chat,basket]){
      dialog.style.setProperty('--advisor-vh',height+'px');
      dialog.style.setProperty('--advisor-offset',(viewport?.offsetTop??0)+'px');
    }
  }
  viewport?.addEventListener('resize',viewportSize,{passive:true});
  viewport?.addEventListener('scroll',viewportSize,{passive:true});
  window.addEventListener('resize',viewportSize,{passive:true});
  viewportSize();

  const control=(label,action)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.addEventListener('click',action);
    return button;
  };

  function focusAfter(open,element){
    if(open.open) element?.focus({preventScroll:true});
  }
  function forwardPlan(url, settings){
    const type=url.match(/planer-(\w+)\.html/)?.[1];
    if(!type)return;
    try{sessionStorage.setItem('ib-v23-handoff-'+type,JSON.stringify(settings));}
    catch { /* The planner still opens when web storage is unavailable. */ }
  }

  function addMessage(text,kind,result){
    const message=document.createElement('article');
    message.className=`advisor-message advisor-${kind}`;
    const para=document.createElement('p');
    para.textContent=text;
    message.append(para);
    if(result?.quote){
      const list=document.createElement('ul');
      list.className='advisor-quote';
      for(const row of result.quote.rows) {
        const li=document.createElement('li');
        const name=document.createElement('strong');
        name.textContent=row.title;
        const quantities=document.createElement('span');
        quantities.textContent=`Kup: ${purchaseLabel(row.quantity,row.units)} · ${row.value===null?'brak ceny':pln(row.value)}`;
        const details=document.createElement('small');
        details.textContent=`${row.detail} · potrzeba ${needLabel(row)}`;
        li.append(name,quantities,details);
        list.append(li);
      }
      message.append(list);
    }
    const actions=document.createElement('div');
    actions.className='advisor-links';
    for(const [label,url,settings] of result?.links??[]) {
      const link=document.createElement('a');
      link.textContent=label;
      link.href=new URL(url,pages);
      if(settings) link.addEventListener('click',()=>forwardPlan(url,settings));
      actions.append(link);
    }
    if(result?.quote) {
      const accept=control('Przejdź do koszyka demo',()=>openBasket(result.quote,accept));
      accept.className='advisor-primary';
      actions.append(accept);
    }
    if(actions.childElementCount)message.append(actions);
    while(log.childElementCount>=44)log.firstElementChild.remove();
    log.append(message);
    log.scrollTop=log.scrollHeight;
    return message;
  }

  function showSuggestions(items){
    suggestions.replaceChildren(...items.slice(0,3).map(example=>control(example,()=>query(example))));
  }

  function newConversation(){
    clearTimeout(pending);
    pending=undefined;
    state=null;
    send.disabled=false;
    input.value='';
    log.replaceChildren();
    addMessage('Pomogę dobrać materiały, policzyć pełne opakowania i przejść do kosztorysu. Napisz, co planujesz.', 'answer');
    showSuggestions(examples);
  }

  function localPrices(){
    try{return JSON.parse(sessionStorage.getItem('ib-v2-prices'))??{};}
    catch{return {};}
  }

  function query(raw){
    const question=raw.trim();
    if(!question || pending)return;
    input.value='';
    if(!containsPersonalData(question)) addMessage(question,'question');
    const status=addMessage('Doradca przygotowuje odpowiedź…','thinking');
    status.setAttribute('role','status');
    send.disabled=true;
    pending=setTimeout(()=>{
      pending=undefined;
      status.remove();
      const result=respond(state,question,localPrices());
      state=result.state;
      addMessage(result.text,'answer',result);
      showSuggestions(result.suggestions??[]);
      send.disabled=false;
    },reduce.matches?0:340);
  }

  launcher.addEventListener('click',()=>{
    const burger=document.querySelector('[data-burger][aria-expanded=true]');
    if(burger) burger.click();
    viewportSize();
    chat.showModal();
    log.scrollTop=log.scrollHeight;
    // The phone keyboard opens only when the user reaches the input.
    focusAfter(chat,minimize);
  });
  chat.addEventListener('close',()=>launcher.focus({preventScroll:true}));
  chat.addEventListener('click',event=>{if(event.target===chat)chat.close();});
  minimize.addEventListener('click',()=>chat.close());
  chat.querySelector('[data-advisor-reset]').addEventListener('click',()=>{
    newConversation();
    chat.querySelector('[data-advisor-reset]').focus({preventScroll:true});
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    query(input.value);
  });

  function chosenRows() {
    return [...cart.rows,...cart.optional.filter(item=>item.selected)];
  }

  function refreshBasket() {
    const rows=chosenRows();
    const summary=basketSummary(rows,cart.fulfillment);
    basket.querySelector('.advisor-empty').hidden=rows.length!==0;
    basket.querySelector('.advisor-total-label').textContent=summary.missing?'Suma pozycji z ceną':'Razem materiały';
    basket.querySelector('.advisor-total').textContent=rows.length && summary.missing===rows.length?'Do uzupełnienia':pln(summary.total);
    basket.querySelector('.advisor-terms').textContent=rows.length?summary.terms:'';
    copy.disabled=!rows.length;
    for(const [data,container] of [[cart.rows,itemList],[cart.optional,extraList]]){
      for(const tr of container.children){
        const row=data.find(value=>value.code===tr.dataset.code);
        const item=summary.items.find(value=>value.code===tr.dataset.code);
        const total=tr.querySelector('.advisor-line-total');
        if(total) total.textContent=item?.value===null?'—':item?pln(item.value):'';
        const quantity=tr.querySelector('input[type=number]');
        if(quantity)quantity.setAttribute('aria-label',`Ilość · ${row.title} (${priceUnit(row.units)})`);
      }
    }
    copyStatus.textContent='';
    fallback.hidden=true;
    return summary;
  }

  function addBasketRow(row,optional=false){
    const element=document.createElement(optional?'div':'li');
    element.className='advisor-line';
    element.dataset.code=row.code;
    const desc=document.createElement(optional?'label':'div');
    desc.className='advisor-line-description';
    if(optional){
      const choose=document.createElement('input');
      choose.type='checkbox';
      choose.checked=row.selected;
      choose.addEventListener('change',()=>{
        row.selected=choose.checked;
        count.hidden=!row.selected;
        refreshBasket();
      });
      desc.append(choose);
    }
    const name=document.createElement('strong');
    name.textContent=row.title;
    const detail=document.createElement('small');
    const color=row.option==='indywidualny'?'kolor indywidualny':demoColors[row.option];
    detail.textContent=[row.detail,color].filter(Boolean).join(' · ');
    const price=document.createElement('small');
    price.textContent=row.price===null?'Brak ceny':`${pln(row.price)} ${priceUnit(row.units)}`;
    const text=document.createElement('span');
    text.append(name,detail,price);
    if(optional){
      const reason=document.createElement('small');
      reason.textContent=demoProducts[row.code].reason;
      text.append(reason);
    }
    desc.append(text);
    element.append(desc);

    const count=document.createElement('div');
    count.className='advisor-line-count';
    const quantity=document.createElement('input');
    const byArea=row.units[0]==='m²';
    quantity.type='number';
    quantity.min=byArea?'.01':'1';
    quantity.max='100000';
    quantity.step=byArea?'.01':'1';
    quantity.inputMode=byArea?'decimal':'numeric';
    quantity.value=row.quantity;
    quantity.addEventListener('input',()=>{
      if(quantity.validity.valid && quantity.valueAsNumber>0){
        row.quantity=quantity.valueAsNumber;
        refreshBasket();
      }
    });
    quantity.addEventListener('change',()=>{
      if(!quantity.validity.valid || !quantity.value) quantity.value=row.quantity;
    });
    const subtotal=document.createElement('strong');
    subtotal.className='advisor-line-total';
    count.append(quantity,subtotal);
    if(optional)count.hidden=!row.selected;
    element.append(count);
    if(!optional){
      const remove=control('Usuń',()=>{
        const index=cart.rows.indexOf(row);
        cart.rows.splice(index,1);
        const nextCount=element.nextElementSibling?.querySelector('input');
        element.remove();
        (nextCount??basket.querySelector('[data-basket-close]')).focus({preventScroll:true});
        refreshBasket();
      });
      remove.setAttribute('aria-label','Usuń '+row.title);
      element.append(remove);
    }
    return element;
  }

  function openBasket(quote,trigger){
    cartTrigger=trigger;
    cart=savedCarts.get(quote)??{ rows:quote.rows.map(row=>({...row})), fulfillment:quote.fulfillment,
      optional:quote.optional.map(code=>({code, ...material(code),family:demoProducts[code].family,price:demoProducts[code].price,quantity:1,selected:false})) };
    savedCarts.set(quote,cart);
    itemList.replaceChildren(...cart.rows.map(row=>addBasketRow(row)));
    extraList.replaceChildren(...cart.optional.map(row=>addBasketRow(row,true)));
    extraField.hidden=!cart.optional.length;
    method.querySelector(`[value="${cart.fulfillment}"]`).checked=true;
    refreshBasket();
    viewportSize();
    basket.showModal();
    focusAfter(basket,basket.querySelector('[data-basket-close]'));
  }

  method.addEventListener('change',event=>{
    cart.fulfillment=event.target.value;
    refreshBasket();
  });
  basket.querySelector('[data-basket-close]').addEventListener('click',()=>basket.close());
  basket.addEventListener('click',event=>{if(event.target===basket)basket.close();});
  basket.addEventListener('close',()=>focusAfter(chat,cartTrigger));
  copy.addEventListener('click',async ()=>{
    const summary=refreshBasket();
    const text=basketRecap(summary,cart.fulfillment);
    try{
      await navigator.clipboard.writeText(text);
      copyStatus.textContent='Podsumowanie demo skopiowane.';
    }catch{
      fallback.value=text;
      fallback.hidden=false;
      fallback.focus();
      fallback.select();
      copyStatus.textContent='Podsumowanie zaznaczone. Możesz je skopiować.';
    }
  });
  newConversation();
}
