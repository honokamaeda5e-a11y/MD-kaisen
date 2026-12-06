let sabaAnimation = null;

function showExplanation(isCorrect) {
  const expDiv = document.getElementById('explanation');
  expDiv.className = isCorrect
    ? 'quiz-explanation show-correct'
    : 'quiz-explanation show-incorrect';
  expDiv.innerHTML = isCorrect
    ? `<strong>正解です！【選択肢 2】</strong><br>
       「鯖の生き腐れ」とは、鯖は自己消化酵素の働きなどによって鮮度が落ちやすく、見た目だけでは鮮度を判断しにくいことを表す言葉です。そのため、昔の一塩保存や現代の「水氷」による急速冷却など、輸送中の鮮度管理が大切です。`
    : `<strong>残念、不正解です...（正解は【選択肢 2】）</strong><br>
       「生き腐れ」は生きている鯖が腐るという意味ではありません。見た目は新鮮そうでも、鮮度が落ちやすい鯖の性質を表した言葉です。`;
}

function playCorrectAnimation() {
  const animationArea = document.getElementById('saba-animation');
  const animationMessage = document.getElementById('animation-message');
  const explanation = document.getElementById('explanation');

  animationArea.hidden = false;
  explanation.className = 'quiz-explanation';
  animationMessage.textContent = '';

  // kusattasaba.json は After Effects から Lottie 形式で書き出したJSONを配置
  if (!window.lottie) {
    animationMessage.textContent = 'アニメーションライブラリを読み込めませんでした。';
    showExplanation(true);
    return;
  }

  if (sabaAnimation) {
    sabaAnimation.destroy();
    sabaAnimation = null;
  }

  sabaAnimation = lottie.loadAnimation({
    container: animationArea,
    renderer: 'svg',
    loop: false,
    autoplay: true,
    path: 'assets/kusattasaba.json'
  });

  sabaAnimation.addEventListener('complete', () => {
    showExplanation(true);
  });

  sabaAnimation.addEventListener('data_failed', () => {
    animationMessage.textContent = 'アニメーションJSONを読み込めません。assets/kusattasaba.json を確認してください。';
    showExplanation(true);
  });
}

function checkAnswer(selectedIndex) {
  const btnNodes = document.querySelectorAll('.option-btn');
  const isCorrect = selectedIndex === 2;

  // 回答後は選択肢を操作できないようにする
  btnNodes.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx + 1 === 2) {
      btn.classList.add('correct');
    } else if (idx + 1 === selectedIndex) {
      btn.classList.add('incorrect');
    }
  });

  if (isCorrect) {
    playCorrectAnimation();
  } else {
    document.getElementById('saba-animation').hidden = true;
    showExplanation(false);
  }
}

// ページ内リンクのスムーススクロール
 document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', event => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
});


// ===== 鯖街道：木箱に入った鯖の移動・経過時間・色変化 =====
document.addEventListener('DOMContentLoaded', () => {
  const routeSection = document.getElementById('sabakaido');
  const localMap = document.getElementById('map-local');
  const japanMap = document.getElementById('map-japan');
  const steps = Array.from(document.querySelectorAll('.route-step'));
  const progressLabel = document.getElementById('route-progress-label');
  const zoomLabel = document.getElementById('map-zoom-label');
  const nationalCaption = document.getElementById('route-national-caption');
  const timeLabel = document.getElementById('journey-time');
  const conditionLabel = document.getElementById('journey-condition');
  if (!routeSection || !localMap || !japanMap || !steps.length) return;

  const setup = () => {
    const routePath = localMap.querySelector('#route-path');
    const packageMarker = localMap.querySelector('#route-package');
    const fishImage = localMap.querySelector('#route-package-fish');
    const saltGroup = localMap.querySelector('#route-salt');
    if (!routePath || !packageMarker || !fishImage) return;

    const routePoints = [
      { label: '出発地・小浜', hours: 0, condition: '一塩にした鯖を出発' },
      { label: '熊川宿を通過', hours: 4, condition: '宿場町を通過' },
      { label: '保坂峠を越える', hours: 8, condition: '山あいの峠道へ' },
      { label: '朽木を通過', hours: 12, condition: '道中を進む' },
      { label: '大原へ', hours: 18, condition: '京の近くへ' },
      { label: '八瀬を通過', hours: 21, condition: '京都の北側を進む' },
      { label: '終着地・出町柳', hours: 24, condition: '鯖が京に到着' }
    ];

    const totalLength = routePath.getTotalLength();
    routePath.style.strokeDasharray = totalLength;
    routePath.style.strokeDashoffset = totalLength;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lerp = (a, b, t) => a + (b - a) * t;

    const updateJourney = (progress) => {
      const p = Math.max(0, Math.min(1, progress));
      const point = routePath.getPointAtLength(totalLength * p);
      routePath.style.strokeDashoffset = totalLength * (1 - p);
      packageMarker.setAttribute('transform', `translate(${point.x} ${point.y})`);

      const elapsed = Math.round(p * 24);
      if (timeLabel) timeLabel.textContent = `${elapsed}時間`;

      const pointIndex = Math.min(routePoints.length - 1, Math.floor(p * routePoints.length));
      const activePoint = routePoints[pointIndex];
      if (progressLabel) progressLabel.textContent = activePoint.label;
      if (conditionLabel) conditionLabel.textContent = activePoint.condition;

      const activeIndex = Math.min(steps.length - 1, Math.floor(p * steps.length));
      steps.forEach((step, i) => step.classList.toggle('is-active', i === activeIndex));

      // 旅が進むほど、魚の青みと明るさが少しずつ落ち着く視覚演出。
      const saturation = lerp(1, 0.48, p);
      const brightness = lerp(1, 0.86, p);
      const sepia = lerp(0, 0.22, p);
      fishImage.style.filter = `saturate(${saturation.toFixed(3)}) brightness(${brightness.toFixed(3)}) sepia(${sepia.toFixed(3)})`;

      // 出発直後に塩を施す演出。道中に入ると塩の粒は消えていく。
      if (saltGroup) {
        const saltOpacity = p < 0.08 ? p / 0.08 : p < 0.2 ? (0.2 - p) / 0.12 : 0;
        saltGroup.setAttribute('opacity', String(Math.max(0, Math.min(.95, saltOpacity))));
      }
    };

    if (window.gsap && window.ScrollTrigger && !reducedMotion) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.create({
        trigger: routeSection,
        start: 'top top+=90',
        end: 'bottom bottom',
        scrub: 1,
        onUpdate: self => updateJourney(Math.min(1, self.progress / 0.78))
      });

      gsap.timeline({
        scrollTrigger: {
          trigger: routeSection, start: 'top top+=90', end: 'bottom bottom', scrub: 1
        }
      })
      .to(localMap, { scale: .72, opacity: 0, duration: .22, ease: 'power1.in' }, .78)
      .fromTo(japanMap, { scale: 2.3, opacity: 0 }, { scale: 1, opacity: 1, duration: .22, ease: 'power1.out' }, .78)
      .to(zoomLabel, { opacity: 0, y: -8, duration: .12 }, .8)
      .to(nationalCaption, { opacity: 1, y: 0, duration: .16 }, .84);
    } else {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const index = steps.indexOf(entry.target);
          if (index >= 0) updateJourney(index / Math.max(1, steps.length - 1));
        });
      }, { threshold: .55 });
      steps.forEach(step => observer.observe(step));
    }
    updateJourney(0);
  };

  setup();
  japanMap.addEventListener('error', () => {
    const note = document.getElementById('map-note');
    if (note) note.textContent = '全国白地図を読み込めません。若狭街道の地図と箱の移動は引き続き表示されます。';
  });
  window.addEventListener('load', () => {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
});


// ===== 現代編：横スクロールで江戸時代から2026年へ =====
document.addEventListener('DOMContentLoaded', () => {
  const section = document.getElementById('modern');
  const panels = document.getElementById('modern-panels');
  const localLayer = document.getElementById('modern-map-local');
  const japanLayer = document.getElementById('modern-map-japan');
  if (!section || !panels || !localLayer || !japanLayer) return;

  // 昔編で使った若狭街道の地図を複製し、同じ地図から全国図へ視点を引く。
  const originalMap = document.querySelector('#map-local svg');
  if (originalMap) {
    const clone = originalMap.cloneNode(true);
    clone.removeAttribute('aria-labelledby');
    const route = clone.querySelector('#route-path');
    if (route) {
      route.style.strokeDasharray = 'none';
      route.style.strokeDashoffset = '0';
    }
    const movingPackage = clone.querySelector('#route-package');
    if (movingPackage) movingPackage.remove();
    localLayer.appendChild(clone);
  }

  const year = document.getElementById('modern-year-value');
  const progressBar = document.getElementById('modern-progress-bar');
  const networkLine = document.getElementById('modern-network-line');
  const networkDots = document.getElementById('modern-network-dots');
  const networkLabels = document.getElementById('modern-network-labels');
  const caption = document.getElementById('modern-map-caption');
  const truck = document.querySelector('.modern-truck');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1,
        invalidateOnRefresh: true
      }
    });

    // 3枚のパネルを横へ送る。
    timeline.to(panels, { xPercent: -66.6667, ease: 'none', duration: 1 }, 0);

    // ローカルの街道地図から全国図へ、カメラを引くようにズームアウト。
    timeline.to(localLayer, { scale: .56, opacity: 0, ease: 'power2.inOut', duration: .62 }, .18);
    timeline.fromTo(japanLayer,
      { scale: 2.15, opacity: 0 },
      { scale: 1, opacity: .9, ease: 'power2.out', duration: .72 }, .34);

    // 江戸時代から2026年へ、年号表示を段階的に更新。
    timeline.call(() => { if (year) year.textContent = '江戸時代'; }, null, 0);
    timeline.call(() => { if (year) year.textContent = '明治・近代'; }, null, .38);
    timeline.call(() => { if (year) year.textContent = '昭和・平成'; }, null, .62);
    timeline.call(() => { if (year) year.textContent = '2026'; }, null, .82);

    timeline.to(networkLine, { opacity: .9, duration: .24 }, .67);
    timeline.to(networkDots, { opacity: 1, duration: .2 }, .72);
    timeline.to(networkLabels, { opacity: 1, duration: .2 }, .75);
    timeline.to(truck, { opacity: 1, x: 0, ease: 'power2.out', duration: .35 }, .48);
    timeline.to(caption, { opacity: 0, duration: .15 }, .3);
    timeline.to(caption, { opacity: 1, duration: .18 }, .82);

    if (progressBar) {
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: self => { progressBar.style.width = `${self.progress * 100}%`; }
      });
    }
  } else {
    // GSAP未対応・動きを減らす設定では、内容を縦に読める状態にする。
    section.classList.add('modern-no-motion');
    if (year) year.textContent = '2026';
    if (japanLayer) japanLayer.style.opacity = '.65';
    if (localLayer) localLayer.style.opacity = '.25';
    if (truck) { truck.style.opacity = '1'; truck.style.transform = 'none'; }
  }

  japanLayer.addEventListener('error', () => {
    if (caption) caption.textContent = '全国地図を読み込めません。輸送の変化は引き続きご覧いただけます。';
  });
  window.addEventListener('load', () => {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
});
