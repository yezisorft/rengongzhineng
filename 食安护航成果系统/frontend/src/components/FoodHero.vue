<template>
  <section class="hall">
    <div class="panorama">
      <img src="/images/sea.webp" fetchpriority="high" alt="舟山渔港风物插画">
      <div class="intro">
        <h1>从工坊到餐桌<br>读懂食品标签</h1>
        <p>核对配料和营养信息，查看每一份食品的致敏提示。</p>
        <div class="actions">
          <a class="primary" href="/label/index.html?view=workshop">工坊核对</a>
          <a class="ghost" href="/label/index.html?view=consumer">消费者看卡</a>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hall{width:var(--page-width);margin:auto;padding-top:20px}
.panorama{isolation:isolate;position:relative;overflow:hidden;background:#f8f2e3;min-height:clamp(380px,31vw,460px);display:flex;align-items:center}
.panorama img,.panorama::after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:66% 47%;z-index:-1}
.panorama img{animation:settle 9s var(--ease-out) both}
.panorama::after{content:"";background:linear-gradient(90deg,#f9f4e8 0%,#f9f4e8e0 26%,#f9f4e880 42%,transparent 62%)}
.intro{color:#163e41;padding:48px clamp(28px,5%,64px)}
h1{font:700 clamp(40px,3.6vw,54px)/1.3 var(--font-serif);letter-spacing:.08em}
.intro p{margin-top:18px;font-size:16px;line-height:1.9;letter-spacing:.05em;color:#3e5552}
.actions{display:flex;gap:14px;margin-top:30px}
.actions a{display:inline-flex;align-items:center;height:46px;padding:0 26px;border:1px solid #143f42;border-radius:var(--radius);font-size:15px;letter-spacing:.12em;transition:background-color .35s,color .35s}
.actions .primary{background:#143f42;color:#fbf7ee}
.actions .primary:hover{background:#0c2f31}
.actions .ghost{background:#fbf6ea80}
.actions .ghost:hover{background:#143f42;color:#fbf7ee}
@keyframes settle{from{transform:scale(1.05)}to{transform:none}}
@media(prefers-reduced-motion:no-preference){
  .intro{animation:in .9s var(--ease-soft) both}
  @keyframes in{from{opacity:0;transform:translateY(16px)}}
}
@media(prefers-reduced-motion:reduce){.panorama img{animation:none}}
@media(max-width:940px){.intro p{max-width:18em}.panorama::after{background:linear-gradient(90deg,#f9f4e8,#f9f4e8c9 38%,transparent 75%)}}
@media(max-width:700px){
  .hall{padding-top:12px}
  .panorama{display:block;min-height:0;padding-bottom:clamp(150px,44vw,220px)}
  .panorama img{height:62%;top:auto;object-position:79% 55%}
  .panorama::after{background:linear-gradient(180deg,#f9f4e8 38%,#f9f4e8ce 55%,transparent 78%)}
  .intro{padding:26px 22px 0}
  h1{font-size:clamp(30px,8vw,38px)}
  .intro p{font-size:14px;margin-top:12px}
  .actions{margin-top:18px;gap:10px}.actions a{height:40px;font-size:14px;padding:0 16px;letter-spacing:.06em}
}
</style>
