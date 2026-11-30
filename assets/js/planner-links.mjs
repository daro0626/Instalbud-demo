const section = document.getElementById(location.hash.slice(1));
const planner = section?.matches('.tool-l > li') ? section.querySelector('a') : null;

location.replace(planner?.href ?? new URL('planery.html', location.href));
