/* Helper to build inner pages quickly */
window.buildInnerPage = function({title, eyebrow, hero, heroImg, crumbs = [], body}){
  document.title = `Naftoon — ${title}`;
  document.body.innerHTML = `
    <div class="stage">
      <div class="page" data-screen-label="${title}">
        <section class="inner-hero" style="height:520px">
          <div class="image" style="background-image:url('${heroImg||"../assets/hero-bg.png"}')"></div>
          <div class="red-stripe"></div>
          <div data-naftoon-header></div>
          <div class="content">
            <div class="crumbs">
              ${crumbs.map((c,i)=>`<span class="${i===crumbs.length-1?'now':''}">${c}</span>${i<crumbs.length-1?'<span class="sep">/</span>':''}`).join('')}
            </div>
            <h1>${hero||title}</h1>
            ${eyebrow?`<div style="font-size:12px;letter-spacing:.25em;color:var(--red);text-transform:uppercase;font-weight:700;margin-top:14px">${eyebrow}</div>`:''}
          </div>
        </section>
        ${body}
        <div data-naftoon-footer></div>
      </div>
    </div>`;
};
