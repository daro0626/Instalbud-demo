import { examples, respond, containsPersonalData, basketSummary, basketRecap, checkoutSummary } from './advisor-engine.mjs?v=2.6';
import { pln } from './planner-engine.mjs?v=2.6';
import { demoProducts, demoColors, demoPaymentMethods } from './demo-stock.mjs?v=2.6';
import { material, purchaseLabel, priceUnit, needLabel } from './material-labels.mjs?v=2.6';

if(typeof CSSViewTransitionRule==='undefined' || !('onpagereveal' in window)){
  document.documentElement.classList.add('page-entry-fallback');
}
// A skipped browser transition still completes the ordinary link navigation.
for(const type of ['pageswap','pagereveal']){
  addEventListener(type,event=>event.viewTransition?.ready.catch(()=>{}));
}

const variant=document.body.className.match(/\bv-([a-e])\b/)?.[1]??'a';
const header=document.querySelector('.hd-act,[data-advisor-header]');
const bubbleDelay=15000;
const bubbleKey='ib-v25-advisor-bubble';
if (header && typeof HTMLDialogElement!=='undefined') mount();

function mount(){
  const pages=new URL(`../../${variant}/`,import.meta.url);
  const fragment=document.createElement('template');
  const icon='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3v-3H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.5 10h9m-9 3.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  fragment.innerHTML=`
    <button class="advisor-about-link" type="button" aria-haspopup="dialog" aria-controls="ib-advisor-about" aria-label="O asystencie"><span class="advisor-about-text">O asystencie</span><span class="advisor-about-symbol" aria-hidden="true">i</span></button>
    <button class="advisor-header-launch" type="button" aria-haspopup="dialog" aria-controls="ib-advisor" aria-label="Otwórz doradcę" title="Doradca INSTALBUD">${icon}</button>
    <div class="advisor-bubble" hidden>
      <button class="advisor-launch" type="button" aria-haspopup="dialog" aria-controls="ib-advisor">${icon}<span>Doradca INSTALBUD</span></button>
      <button class="advisor-hide-bubble" type="button" aria-label="Ukryj dymek doradcy" title="Ukryj dymek doradcy">×</button>
    </div>
    <dialog class="advisor-dialog advisor-chat" id="ib-advisor" aria-labelledby="ib-advisor-title" aria-describedby="ib-advisor-mode">
      <header class="advisor-head">
        <div><h2 id="ib-advisor-title">Doradca INSTALBUD</h2><p id="ib-advisor-mode">Tryb demonstracyjny • symulowane ceny, dostępność i terminy</p></div>
        <button type="button" class="advisor-close" data-advisor-close aria-label="Zamknij doradcę" title="Zamknij doradcę">×</button>
        <div class="advisor-tools"><button type="button" data-advisor-about aria-haspopup="dialog" aria-controls="ib-advisor-about" aria-label="O asystencie"><span class="advisor-about-text">O asystencie</span><span class="advisor-about-symbol" aria-hidden="true">i</span></button><button type="button" data-advisor-reset>Nowa rozmowa</button></div>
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
    <dialog class="advisor-dialog advisor-about" id="ib-advisor-about" aria-labelledby="ib-about-title">
      <header class="advisor-head">
        <h2 id="ib-about-title">O asystencie</h2>
        <button type="button" class="advisor-close" data-about-close aria-label="Zamknij informacje o asystencie">×</button>
      </header>
      <div class="advisor-about-copy">
        <p>Doradca INSTALBUD pomaga oszacować ilości materiałów, przeliczyć pełne opakowania i porównać ceny z katalogu. Z rozmowy możesz przejść do planera, zapisać kosztorys PDF albo sprawdzić listę w koszyku.</p>
        <p>To lokalna symulacja regułowa. Dostępność i terminy pochodzą z przykładowego magazynu. W koszyku możesz przećwiczyć wybór dostawy i płatności na fikcyjnych danych.</p>
      </div>
      <footer><button type="button" class="advisor-primary" data-about-chat>Przejdź do rozmowy</button></footer>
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
        <p class="advisor-terms"></p>
        <textarea class="advisor-copy-fallback" readonly aria-label="Podsumowanie do skopiowania" hidden></textarea>
      </div>
      <footer class="advisor-basket-footer">
        <div><span class="advisor-total-label">Razem materiały</span><strong class="advisor-total" role="status"></strong></div>
        <div class="advisor-basket-actions">
          <button type="button" class="advisor-primary" data-checkout-next><span class="advisor-cta-wide">Przejdź do dostawy i zapłać</span><span class="advisor-cta-compact">Dostawa i płatność</span></button>
          <button type="button" class="advisor-link-button" data-basket-copy>Kopiuj podsumowanie</button>
        </div>
        <p class="advisor-copy-status" role="status"></p>
      </footer>
    </dialog>
    <dialog class="advisor-dialog advisor-checkout" id="ib-checkout" aria-labelledby="ib-checkout-title" aria-describedby="ib-checkout-mode">
      <header class="advisor-head">
        <div><h2 id="ib-checkout-title">Dostawa i płatność</h2><p id="ib-checkout-mode">Tryb demonstracyjny. Symulacja bez obciążenia i wysyłki zamówienia.</p></div>
        <button type="button" class="advisor-close" data-checkout-back aria-label="Wróć do koszyka" title="Wróć do koszyka">×</button>
      </header>
      <form class="advisor-checkout-form" autocomplete="off">
        <div class="advisor-checkout-content">
          <fieldset class="advisor-method"><legend>Sposób odbioru</legend>
            <label><input type="radio" name="fulfillment" value="pickup"> Odbiór w składzie</label>
            <label><input type="radio" name="fulfillment" value="delivery"> Dostawa demo</label>
          </fieldset>
          <p class="advisor-terms" data-checkout-delivery-label></p>
          <dl class="advisor-checkout-prices" aria-live="polite">
            <div><dt>Materiały brutto</dt><dd data-checkout-materials></dd></div>
            <div><dt>Dostawa · koszt orientacyjny</dt><dd data-checkout-delivery></dd></div>
            <div class="advisor-checkout-total"><dt>Łącznie brutto · demo</dt><dd data-checkout-total></dd></div>
          </dl>
          <p data-checkout-missing hidden>Wróć do koszyka i usuń pozycje bez ceny, aby obliczyć pełną kwotę.</p>
          <fieldset class="advisor-method"><legend>Przykładowa metoda płatności</legend>
            ${Object.entries(demoPaymentMethods).map(([key,label])=>`<label><input type="radio" name="payment" value="${key}" required> ${label}</label>`).join('')}
          </fieldset>
        </div>
        <footer class="advisor-checkout-actions">
          <button type="button" class="advisor-link-button" data-checkout-back>Wróć do koszyka</button>
          <button type="submit" class="advisor-primary" data-checkout-pay>Symuluj płatność</button>
        </footer>
      </form>
      <section class="advisor-confirmation" data-checkout-confirmation hidden>
        <h3 tabindex="-1">Symulowane zamówienie potwierdzone</h3>
        <p data-checkout-confirmed-summary></p>
        <p>To potwierdzenie demonstracyjne. Płatność i zamówienie pozostają w tej przeglądarce.</p>
        <button type="button" class="advisor-primary" data-checkout-back>Wróć do koszyka</button>
      </section>
    </dialog>`;
  const [aboutLink,headerLaunch,bubble,chat,about,basket,checkout]=fragment.content.children;
  const launcher=bubble.querySelector('.advisor-launch');
  const hideBubble=bubble.querySelector('.advisor-hide-bubble');
  header.append(aboutLink,headerLaunch);
  document.body.append(bubble,chat,about,basket,checkout);

  const log=chat.querySelector('.advisor-transcript');
  const suggestions=chat.querySelector('.advisor-suggestions');
  const form=chat.querySelector('form');
  const input=form.elements[0];
  const send=form.querySelector('button');
  const closeChat=chat.querySelector('[data-advisor-close]');
  const closeAbout=about.querySelector('[data-about-close]');
  const talk=about.querySelector('[data-about-chat]');
  const itemList=basket.querySelector('.advisor-items');
  const extraList=basket.querySelector('.advisor-extra-rows');
  const extraField=basket.querySelector('.advisor-extras');
  const copy=basket.querySelector('[data-basket-copy]');
  const checkoutNext=basket.querySelector('[data-checkout-next]');
  const fallback=basket.querySelector('.advisor-copy-fallback');
  const copyStatus=basket.querySelector('.advisor-copy-status');
  const checkoutForm=checkout.querySelector('form');
  const checkoutPay=checkout.querySelector('[data-checkout-pay]');
  const confirmation=checkout.querySelector('[data-checkout-confirmation]');
  const viewport=window.visualViewport;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const savedCarts=new WeakMap();
  let state, pending, cart, cartTrigger, aboutOpener, chatOpener, layoutFrame, bubbleTimer, repositionUntil=0;
  const dock=document.querySelector('.vsw');
  const closers=new WeakMap();
  let bubbleState={start:Date.now(),shown:false,dismissed:false};

  function writeBubbleState(){
    try { sessionStorage.setItem(bubbleKey,JSON.stringify(bubbleState)); } catch { /* Optional. */ }
  }
  function syncBubble(){
    clearTimeout(bubbleTimer);
    try {
      const saved=JSON.parse(sessionStorage.getItem(bubbleKey));
      if(saved && Number.isFinite(saved.start))bubbleState=saved;
      else writeBubbleState();
    } catch { /* Keep the same state on this page. */ }
    const remaining=bubbleState.start+bubbleDelay-Date.now();
    if(bubbleState.dismissed || remaining>0){
      bubble.hidden=true;
      document.documentElement.classList.remove('advisor-stack');
      if(!bubbleState.dismissed)bubbleTimer=setTimeout(syncBubble,remaining);
      return;
    }
    if(!bubbleState.shown){
      bubble.dataset.attention='';
      bubbleState.shown=true;
      writeBubbleState();
    }
    bubble.hidden=false;
    queueLayout();
  }
  hideBubble.addEventListener('click',()=>{
    bubbleState.dismissed=true;
    writeBubbleState();
    syncBubble();
    headerLaunch.focus({preventScroll:true});
  });

  function placeLauncher(){
    layoutFrame=0;
    const w=innerWidth, h=innerHeight, box=dock?.getBoundingClientRect();
    const width=bubble.offsetWidth, height=bubble.offsetHeight;
    if(!width || !height)return;
    const edge=Math.max(12,Math.min(w*.03,48));
    const right=w-edge-width;
    const safeGap=h-(viewport?.height??h)-(viewport?.offsetTop??0);
    const usesStack=box && box.right>right && box.top<h-safeGap;
    const stacked=box && usesStack ? h-box.top+7 : 0;
    const bottom=Math.max(safeGap+12,stacked);
    const pageHeader=header.closest('.hd');
    const ceiling=Math.max(10,pageHeader?.getBoundingClientRect().bottom??0)+6;
    const maxLift=h-ceiling-height;
    const controls=[...document.querySelectorAll('main .btn, main button, main input, main select, main textarea, .pscene-steps ol, .pscene-tag, .pscene-bar')]
      .map(el=>el.getBoundingClientRect()).filter(r=>r.width && r.height && r.bottom>ceiling && r.top<h);
    const isBlocked=(x,b)=>controls.some(r=>r.left<x+width && r.right>x && r.bottom>h-b-height && r.top<h-b);
    const breaks=[bottom,...controls.map(rect=>h-rect.top+.5).filter(b=>b>bottom && b<maxLift)].sort((a,b)=>a-b);
    let lift=bottom, left=false;
    for(const offset of breaks){
      if(!isBlocked(right,offset)){lift=offset;break;}
      const dockClear=!box || box.left>=edge+width || h-offset<=box.top;
      if(dockClear && !isBlocked(edge,offset)){lift=offset;left=true;break;}
    }
    bubble.style.setProperty('--advisor-lift',lift+'px');
    bubble.toggleAttribute('data-advisor-left',left);
    document.documentElement.classList.toggle('advisor-stack',Boolean(usesStack));
    if(performance.now()<repositionUntil)queueLayout();
  }
  function queueLayout(){
    if(!layoutFrame)layoutFrame=requestAnimationFrame(placeLauncher);
  }
  function viewportSize(){
    const height=viewport?.height??innerHeight;
    const keepNewest=chat.open && (document.activeElement===input || log.scrollHeight-log.scrollTop-log.clientHeight<30);
    for(const dialog of [chat,about,basket,checkout]){
      dialog.style.setProperty('--advisor-vh',height+'px');
      dialog.style.setProperty('--advisor-offset',(viewport?.offsetTop??0)+'px');
    }
    if(keepNewest)requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight;});
    queueLayout();
  }
  viewport?.addEventListener('resize',viewportSize,{passive:true});
  viewport?.addEventListener('scroll',viewportSize,{passive:true});
  window.addEventListener('resize',viewportSize,{passive:true});
  window.addEventListener('scroll',queueLayout,{passive:true});
  window.addEventListener('load',queueLayout,{once:true});
  document.addEventListener('transitionrun', event=>{
    if(event.propertyName==='transform' && event.target.matches?.('main .rv') &&
      event.target.querySelector('button,input,textarea,select,.btn')){
      repositionUntil=performance.now()+1200;
      queueLayout();
    }
  });
  const targets=new ResizeObserver(queueLayout);
  targets.observe(bubble);
  if(dock)targets.observe(dock);
  document.addEventListener('input',queueLayout,{passive:true});
  viewportSize();
  syncBubble();
  window.addEventListener('pageshow',syncBubble);

  function dismiss(dialog,after){
    if(!dialog.open || closers.has(dialog))return;
    if(reduce.matches){dialog.close();after?.();return;}
    dialog.dataset.closing='';
    function finish(){
      dialog.removeEventListener('animationend',onEnd);
      clearTimeout(closers.get(dialog));
      closers.delete(dialog);
      delete dialog.dataset.closing;
      dialog.close();
      after?.();
    }
    function onEnd(event){if(event.target===dialog && event.animationName==='advisor-exit')finish();}
    closers.set(dialog,setTimeout(finish,230));
    dialog.addEventListener('animationend',onEnd);
  }
  for(const dialog of [chat,about,basket,checkout]){
    dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss(dialog);});
    dialog.addEventListener('click',event=>{if(event.target===dialog)dismiss(dialog);});
  }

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

  function closeMenu(){
    document.querySelector('[data-burger][aria-expanded=true]')?.click();
  }
  function openChat(event){
    if(chat.open)return;
    chatOpener=event?.currentTarget??headerLaunch;
    closeMenu();
    viewportSize();
    chat.showModal();
    log.scrollTop=log.scrollHeight;
    focusAfter(chat,closeChat);
  }
  function openAbout(opener){
    if(about.open)return;
    closeMenu();
    aboutOpener=opener;
    talk.textContent=chat.open?'Wróć do rozmowy':'Przejdź do rozmowy';
    viewportSize();
    about.showModal();
    focusAfter(about,closeAbout);
  }
  launcher.addEventListener('click',openChat);
  headerLaunch.addEventListener('click',openChat);
  chat.addEventListener('close',()=>{
    (chatOpener===launcher && !bubble.hidden?launcher:headerLaunch).focus({preventScroll:true});
  });
  closeChat.addEventListener('click',()=>dismiss(chat));
  aboutLink.addEventListener('click',()=>openAbout(aboutLink));
  const insideAbout=chat.querySelector('[data-advisor-about]');
  insideAbout.addEventListener('click',()=>openAbout(insideAbout));
  about.addEventListener('close',()=>{
    if(!chat.open || aboutOpener===insideAbout)aboutOpener?.focus({preventScroll:true});
  });
  closeAbout.addEventListener('click',()=>dismiss(about));
  talk.addEventListener('click',()=>dismiss(about,openChat));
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
    checkoutNext.disabled=!rows.length;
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
    refreshBasket();
    viewportSize();
    basket.showModal();
    focusAfter(basket,basket.querySelector('[data-basket-close]'));
  }

  basket.querySelector('[data-basket-close]').addEventListener('click',()=>dismiss(basket));
  basket.addEventListener('close',()=>focusAfter(chat,cartTrigger));
  function refreshCheckout(){
    const summary=checkoutSummary(chosenRows(),cart.fulfillment,cart.payment);
    checkout.querySelector('[data-checkout-delivery-label]').textContent=summary.delivery.label;
    checkout.querySelector('[data-checkout-materials]').textContent=summary.missing?'Suma częściowa: '+pln(summary.materials):pln(summary.materials);
    checkout.querySelector('[data-checkout-delivery]').textContent=pln(summary.delivery.cents/100);
    checkout.querySelector('[data-checkout-total]').textContent=summary.total===null?'Do uzupełnienia':pln(summary.total);
    checkout.querySelector('[data-checkout-missing]').hidden=!summary.missing;
    checkoutPay.disabled=!summary.ready;
    return summary;
  }

  checkoutNext.addEventListener('click',()=>{
    checkoutForm.hidden=false;
    confirmation.hidden=true;
    for(const option of checkoutForm.elements.fulfillment)option.checked=option.value===cart.fulfillment;
    for(const option of checkoutForm.elements.payment)option.checked=option.value===cart.payment;
    refreshCheckout();
    viewportSize();
    checkout.showModal();
    focusAfter(checkout,checkoutForm.querySelector('[name="fulfillment"]:checked'));
  });
  checkoutForm.addEventListener('change',event=>{
    if(event.target.name==='fulfillment'){
      cart.fulfillment=event.target.value;
      refreshBasket();
    }else if(event.target.name==='payment')cart.payment=event.target.value;
    refreshCheckout();
  });
  checkoutForm.addEventListener('submit',event=>{
    event.preventDefault();
    const summary=refreshCheckout();
    if(!summary.ready)return;
    confirmation.querySelector('[data-checkout-confirmed-summary]').textContent='Kwota demo: '+pln(summary.total)+' · '+summary.delivery.label+' · '+summary.paymentLabel;
    checkoutForm.hidden=true;
    confirmation.hidden=false;
    confirmation.querySelector('h3').focus();
  });
  checkout.addEventListener('click',event=>{
    if(event.target.closest('[data-checkout-back]'))dismiss(checkout);
  });
  checkout.addEventListener('close',()=>focusAfter(basket,checkoutNext));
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
