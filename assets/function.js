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
       「生き腐れ」は生きている鯖が腐ったり、すぐに変色してしまったりするという意味ではありません。見た目は新鮮そうでも、鮮度が落ちやすい鯖の性質を表した言葉です。`;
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

  // 0〜105フレームを通常再生 → 105〜154フレームを繰り返して、においの動きをループさせる
  const INTRO_END = 105;
  const LOOP_START = 105;
  const LOOP_END = 154;

  sabaAnimation = lottie.loadAnimation({
    container: animationArea,
    renderer: 'svg',
    loop: false,
    autoplay: false,
    path: 'lottie/kusattasaba.json'
  });

  let introDone = false;
  sabaAnimation.addEventListener('DOMLoaded', () => {
    sabaAnimation.playSegments([0, INTRO_END], true);
  });

  sabaAnimation.addEventListener('complete', () => {
    if (introDone) return;
    introDone = true;
    // ここから105〜154フレームを繰り返す
    sabaAnimation.loop = true;
    sabaAnimation.playSegments([LOOP_START, LOOP_END], true);
    showExplanation(true);
  });

  sabaAnimation.addEventListener('data_failed', () => {
    animationMessage.textContent = 'アニメーションJSONを読み込めません。kusattasaba.json を確認してください。';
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

// ===== 江戸（昔）⇄ 現代：横スクロール切り替え＋地図・カード連動 =====
document.addEventListener('DOMContentLoaded', () => {
  const eraShowcase = document.getElementById('era-showcase');
  const eraSticky = document.getElementById('era-sticky');
  const eraTrack = document.getElementById('era-track');
  const switcherFill = document.getElementById('era-switcher-fill');
  const eraTabs = Array.from(document.querySelectorAll('.era-tab'));
  const eraBridge = document.getElementById('era-bridge');
  const switcherBar = document.querySelector('.era-switcher-bar');

  // 江戸セクション要素
  const routeSection = document.getElementById('sabakaido');
  const localMap = document.getElementById('map-local');
  const edoJapanMap = document.getElementById('map-japan');
  const edoStepsViewport = document.getElementById('edo-steps-viewport');
  const edoStepsList = document.getElementById('route-steps');
  const edoSteps = Array.from(document.querySelectorAll('#route-steps .route-step'));
  const edoProgressLabel = document.getElementById('route-progress-label');
  const edoZoomLabel = document.getElementById('map-zoom-label');
  const edoNationalCaption = document.getElementById('route-national-caption');
  const edoTimeLabel = document.getElementById('journey-time');
  const edoConditionLabel = document.getElementById('journey-condition');

  const routePath = localMap ? localMap.querySelector('#route-path') : null;
  const packageMarker = localMap ? localMap.querySelector('#route-package') : null;
  const fishImage = localMap ? localMap.querySelector('#route-package-fish') : null;
  const saltGroup = localMap ? localMap.querySelector('#route-salt') : null;

  // 現代セクション要素
  const modernSection = document.getElementById('modern');
  const modernMainRoute = document.getElementById('modern-main-route');
  const truckMarker = document.getElementById('modern-truck-marker');
  const camera = document.getElementById('modern-camera');
  const modernJapanMap = document.getElementById('modern-map-japan');
  const modernStepsViewport = document.getElementById('modern-steps-viewport');
  const modernStepsList = document.getElementById('modern-steps');
  const modernSteps = Array.from(document.querySelectorAll('#modern-steps .route-step'));
  const branchRoutes = document.getElementById('modern-branch-routes');
  const branchDots = document.getElementById('modern-branch-dots');
  const branchLabels = document.getElementById('modern-branch-labels');
  const modernProgressLabel = document.getElementById('modern-progress-label');
  const modernTimeLabel = document.getElementById('modern-elapsed-time');
  const modernConditionLabel = document.getElementById('modern-condition');
  const modernProgressBar = document.getElementById('modern-progress-bar');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = t => t * t * (3 - 2 * t);

  const syncStepsViewport = (viewport, list, progress) => {
    if (!viewport || !list) return;
    const p = Math.max(0, Math.min(1, progress));
    const maxShift = Math.max(0, list.scrollHeight - viewport.clientHeight);
    list.style.transform = `translate3d(0, ${(-maxShift * p).toFixed(1)}px, 0)`;
  };

  // --- 江戸セクション更新 ---
  const edoPoints = [
    { label: '出発地・小浜', condition: '一塩にした鯖を出発' },
    { label: '熊川宿を通過', condition: '宿場町を通過' },
    { label: '保坂峠を越える', condition: '山あいの峠道へ' },
    { label: '朽木を通過', condition: '道中を進む' },
    { label: '大原へ', condition: '京の近くへ' },
    { label: '八瀬を通過', condition: '京都の北側を進む' },
    { label: '終着地・出町柳', condition: '鯖が京に到着' }
  ];
  const edoTotalLength = routePath ? routePath.getTotalLength() : 0;
  if (routePath) {
    routePath.style.strokeDasharray = edoTotalLength;
    routePath.style.strokeDashoffset = edoTotalLength;
  }

  const updateEdoJourney = (progress, syncScrollList = false) => {
    if (!routePath || !packageMarker || !fishImage) return;
    const p = Math.max(0, Math.min(1, progress));
    const point = routePath.getPointAtLength(edoTotalLength * p);
    routePath.style.strokeDashoffset = edoTotalLength * (1 - p);
    packageMarker.setAttribute('transform', `translate(${point.x} ${point.y})`);

    if (edoTimeLabel) edoTimeLabel.textContent = `${Math.round(p * 24)}時間`;

    const pointIndex = Math.min(edoPoints.length - 1, Math.floor(p * edoPoints.length));
    const activePoint = edoPoints[pointIndex];
    if (edoProgressLabel) edoProgressLabel.textContent = activePoint.label;
    if (edoConditionLabel) edoConditionLabel.textContent = activePoint.condition;

    const activeIndex = Math.min(edoSteps.length - 1, Math.floor(p * edoSteps.length));
    edoSteps.forEach((step, i) => step.classList.toggle('is-active', i === activeIndex));

    const saturation = lerp(1, 0.48, p);
    const brightness = lerp(1, 0.86, p);
    const sepia = lerp(0, 0.22, p);
    fishImage.style.filter = `saturate(${saturation.toFixed(3)}) brightness(${brightness.toFixed(3)}) sepia(${sepia.toFixed(3)})`;

    if (saltGroup) {
      const saltOpacity = p < 0.08 ? p / 0.08 : p < 0.2 ? (0.2 - p) / 0.12 : 0;
      saltGroup.setAttribute('opacity', String(Math.max(0, Math.min(.95, saltOpacity))));
    }

    if (syncScrollList) {
      syncStepsViewport(edoStepsViewport, edoStepsList, p);
    }
  };

  const updateEdoZoomOut = (zoomProgress) => {
    const z = Math.max(0, Math.min(1, zoomProgress));
    if (localMap) {
      localMap.style.transform = `scale(${lerp(1, 0.72, z).toFixed(3)})`;
      localMap.style.opacity = (1 - z).toFixed(3);
    }
    if (edoJapanMap) {
      edoJapanMap.style.transform = `scale(${lerp(2.3, 1, z).toFixed(3)})`;
      edoJapanMap.style.opacity = z.toFixed(3);
    }
    if (edoZoomLabel) {
      const labelFade = Math.max(0, Math.min(1, z / 0.55));
      edoZoomLabel.style.opacity = (1 - labelFade).toFixed(3);
      edoZoomLabel.style.transform = `translateY(${(-8 * labelFade).toFixed(1)}px)`;
    }
    if (edoNationalCaption) {
      const capFade = Math.max(0, Math.min(1, (z - 0.25) / 0.65));
      edoNationalCaption.style.opacity = capFade.toFixed(3);
      edoNationalCaption.style.transform = `translate(-50%, calc(-50% + ${(14 * (1 - capFade)).toFixed(1)}px))`;
    }
  };

  // --- 現代セクション更新 ---
  const modernWaypoints = [
    { until: 0.14, label: '出発地・若狭（小浜）', condition: '若狭で水揚げ・水氷（0〜5℃）で急速冷却' },
    { until: 0.36, label: '京都を通過', condition: '0〜5℃の保冷トラックで京方面へ' },
    { until: 0.62, label: '名古屋を通過', condition: '高速道路網を定温保冷で東へ' },
    { until: 0.78, label: '東京（豊洲）に到着', condition: '青銀色の鮮度を保ったまま豊洲市場へ' },
    { until: 1.01, label: '日本全国へ展開', condition: '札幌・仙台・大阪・福岡へ翌朝配送' }
  ];
  const modernTotalLength = modernMainRoute ? modernMainRoute.getTotalLength() : 0;
  if (modernMainRoute) {
    modernMainRoute.style.strokeDasharray = modernTotalLength;
    modernMainRoute.style.strokeDashoffset = modernTotalLength;
  }

  const updateModernJourney = (progress, syncScrollList = false) => {
    if (!modernMainRoute || !truckMarker) return;
    const p = Math.max(0, Math.min(1, progress));
    const routeProgress = Math.min(1, p / 0.75);
    const point = modernMainRoute.getPointAtLength(modernTotalLength * routeProgress);

    modernMainRoute.style.strokeDashoffset = modernTotalLength * (1 - routeProgress);
    truckMarker.setAttribute('transform', `translate(${point.x} ${point.y})`);

    if (routeProgress >= 0.98) {
      modernMainRoute.setAttribute('marker-end', 'url(#modern-arrow-main)');
    } else {
      modernMainRoute.removeAttribute('marker-end');
    }

    if (camera) {
      const camT = easeInOut(Math.max(0, Math.min(1, (p - 0.2) / 0.65)));
      const tx = 500;
      const ty = lerp(452, 538, camT);
      const sc = lerp(1.65, 1, camT);
      const cx = lerp(665, 500, camT);
      const cy = lerp(525, 538, camT);
      camera.setAttribute(
        'transform',
        `translate(${tx} ${ty.toFixed(1)}) scale(${sc.toFixed(4)}) translate(${-cx.toFixed(1)} ${-cy.toFixed(1)})`
      );
    }

    const branchOpacity = Math.max(0, Math.min(1, (p - 0.72) / 0.2));
    [branchRoutes, branchDots, branchLabels].forEach(el => {
      if (el) el.setAttribute('opacity', branchOpacity.toFixed(3));
    });

    if (modernTimeLabel) {
      modernTimeLabel.textContent = p >= 0.78 ? '8時間〜翌朝' : `${Math.round(routeProgress * 8)}時間`;
    }

    const activeWaypoint = modernWaypoints.find(wp => p < wp.until) || modernWaypoints[modernWaypoints.length - 1];
    if (modernProgressLabel) modernProgressLabel.textContent = activeWaypoint.label;
    if (modernConditionLabel) modernConditionLabel.textContent = activeWaypoint.condition;

    const activeIndex = Math.min(modernSteps.length - 1, Math.floor(p * modernSteps.length));
    modernSteps.forEach((step, i) => step.classList.toggle('is-active', i === activeIndex));

    if (modernProgressBar) modernProgressBar.style.width = `${(p * 100).toFixed(1)}%`;

    if (syncScrollList) {
      syncStepsViewport(modernStepsViewport, modernStepsList, p);
    }
  };

  // --- 横スクロール切り替え全体の統合ステージ ---
  let eraTrigger = null;
  const EDO_ROUTE_END = 0.36;
  const EDO_ZOOM_END = 0.45;
  const SLIDE_END = 0.60;

  const updateStage = (totalProgress) => {
    const t = Math.max(0, Math.min(1, totalProgress));

    // 1. 江戸編（ルート移動 + ズームアウト）
    const edoRouteP = Math.min(1, t / EDO_ROUTE_END);
    updateEdoJourney(edoRouteP, true);

    const edoZoomP = Math.max(0, Math.min(1, (t - EDO_ROUTE_END) / (EDO_ZOOM_END - EDO_ROUTE_END)));
    updateEdoZoomOut(edoZoomP);

    // 2. 江戸 → 現代 横スクロール切り替え
    const slideRaw = Math.max(0, Math.min(1, (t - EDO_ZOOM_END) / (SLIDE_END - EDO_ZOOM_END)));
    const slideT = easeInOut(slideRaw);
    if (eraTrack) {
      eraTrack.style.transform = `translate3d(${(-50 * slideT).toFixed(4)}%, 0, 0)`;
    }
    if (switcherFill) {
      switcherFill.style.width = `${(slideT * 100).toFixed(1)}%`;
    }
    // 切り替え中だけ中央に橋渡しカードを出し、下部バーの色も江戸(暖)→現代(寒)へ
    if (eraBridge) {
      const mid = Math.max(0, 1 - Math.abs(slideT - 0.5) * 2.6);
      eraBridge.style.opacity = mid.toFixed(3);
      eraBridge.style.transform = `translate(-50%, calc(-50% + ${(10 * (1 - mid)).toFixed(1)}px))`;
    }
    if (switcherBar) {
      const warm = [239, 230, 210], cool = [233, 239, 240];
      switcherBar.style.background = `rgb(${warm.map((w, i) => Math.round(lerp(w, cool[i], slideT))).join(',')})`;
    }
    eraTabs.forEach(tab => {
      const target = tab.dataset.eraTarget;
      const active = target === 'modern' ? slideT >= 0.5 : slideT < 0.5;
      tab.classList.toggle('is-active', active);
    });

    // 3. 現代編（保冷トラック + ルート + 全国展開）
    const modernP = Math.max(0, Math.min(1, (t - SLIDE_END) / (1 - SLIDE_END)));
    updateModernJourney(modernP, true);
  };

  if (eraShowcase && eraSticky && eraTrack && window.gsap && window.ScrollTrigger && !reducedMotion) {
    eraShowcase.classList.add('era-js-active');
    gsap.registerPlugin(ScrollTrigger);
    eraTrigger = ScrollTrigger.create({
      trigger: eraShowcase,
      pin: eraSticky,
      start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * 5.4)}`,
      scrub: 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: self => updateStage(self.progress)
    });
    updateStage(0);
  } else {
    // 動きを減らす設定またはGSAP未読込時は縦並びでスクロール連動
    if (edoSteps.length) {
      const edoObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const index = edoSteps.indexOf(entry.target);
          if (index >= 0) updateEdoJourney(index / Math.max(1, edoSteps.length - 1), false);
        });
      }, { threshold: .55 });
      edoSteps.forEach(step => edoObserver.observe(step));
    }
    if (modernSteps.length) {
      const modernObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const index = modernSteps.indexOf(entry.target);
          if (index >= 0) updateModernJourney(index / Math.max(1, modernSteps.length - 1), false);
        });
      }, { threshold: .55 });
      modernSteps.forEach(step => modernObserver.observe(step));
    }
    updateEdoJourney(0, false);
    updateModernJourney(0, false);
  }

  // ページ内リンクと時代タブのスムーズ移動（横スクロール内の位置にも対応）
  const scrollToEra = (eraId) => {
    if (eraTrigger) {
      const ratio = eraId === 'modern' ? 0.62 : 0.01;
      const targetY = eraTrigger.start + (eraTrigger.end - eraTrigger.start) * ratio;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return true;
    }
    const fallbackEl = document.getElementById(eraId);
    if (fallbackEl) {
      fallbackEl.scrollIntoView({ behavior: 'smooth' });
      return true;
    }
    return false;
  };

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', event => {
      const href = anchor.getAttribute('href');
      if (href === '#sabakaido' || href === '#modern') {
        event.preventDefault();
        scrollToEra(href.slice(1));
        return;
      }
      const target = document.querySelector(href);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  eraTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      scrollToEra(tab.dataset.eraTarget);
    });
  });

  if (edoJapanMap) {
    edoJapanMap.addEventListener('error', () => {
      const note = document.getElementById('map-note');
      if (note) note.textContent = '全国白地図を読み込めません。若狭街道の地図と箱の移動は引き続き表示されます。';
    });
  }
  if (modernJapanMap) {
    modernJapanMap.addEventListener('error', () => {
      const note = document.getElementById('modern-map-note');
      if (note) note.textContent = '全国白地図を読み込めません。ルートとトラックの移動は引き続き表示されます。';
    });
  }
  // --- おわりに：鯖の比較を順に表示 ---
  const endingSec = document.getElementById('ending');
  if (endingSec && 'IntersectionObserver' in window && !reducedMotion) {
    endingSec.classList.add('ending-js');
    const endObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-shown');
        endObserver.unobserve(entry.target);
      });
    }, { threshold: .25 });
    endingSec.querySelectorAll('.ending-fish, .ending-arrow, .ending-message').forEach(el => endObserver.observe(el));
  }

  window.addEventListener('load', () => {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
});