import React, { useState, useEffect, useRef } from 'react';

// 2026년 A2B2 (PPI / P-CAB) 원외처방 시장 분석 기준 데이터 (60세 이상 고령 환자군)
const MARKET_DATA_2026 = {
  claimShare: 52, // 총 처방건수 중 60세 이상 비중 (%)
  volumeShare: 68, // 총 처방량 중 60세 이상 비중 (%)
};

/**
 * 부드러운 Ease-Out 지수 곡선 카운트업 훅
 */
function useAnimatedNumber(target, active, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }

    let rafId = null;
    let startTime = null;

    const tick = (now) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setValue(Math.round(eased * target));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, active, duration]);

  return value;
}

/**
 * 실시간 반응형 다중 SVG 파동 배경 컴포넌트
 */
function ReactiveWaveCanvas({ percentage }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let rafId;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const speed = 1.4 + (percentage / 100) * 4.8;
      setPhase((prev) => (prev + dt * speed) % (Math.PI * 200));
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [percentage]);

  const amp1 = 14 + (percentage / 100) * 28;
  const amp2 = 10 + (percentage / 100) * 22;
  const intensity = percentage / 100;

  const buildWavePath = (baseY, amplitude, frequency, wavePhase, height = 340) => {
    const points = [];
    const width = 440;
    const step = 12;
    for (let x = 0; x <= width + step; x += step) {
      const angle = (x / width) * Math.PI * 2 * frequency + wavePhase;
      const y = baseY + Math.sin(angle) * amplitude;
      points.push(`${x === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    points.push(`L ${width} ${height} L 0 ${height} Z`);
    return points.join(' ');
  };

  const wave1Path = buildWavePath(120, amp1, 1.5, phase);
  const wave2Path = buildWavePath(148, amp2, 2.1, phase * 1.35 + 1.4);

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] overflow-hidden transition-all duration-300"
      style={{
        opacity: 0.45 + intensity * 0.5,
      }}
    >
      <div
        className="absolute inset-x-0 bottom-0 h-full transition-all duration-300"
        style={{
          background: `radial-gradient(circle at 50% 85%, rgba(109, 40, 217, ${
            0.14 + intensity * 0.28
          }), rgba(79, 70, 229, ${0.06 + intensity * 0.14}) 55%, transparent 80%)`,
        }}
      />

      <svg
        viewBox="0 0 440 340"
        preserveAspectRatio="none"
        className="w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nexiumWaveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.18 + intensity * 0.28} />
            <stop offset="50%" stopColor="#5B21B6" stopOpacity={0.25 + intensity * 0.35} />
            <stop offset="100%" stopColor="#4338CA" stopOpacity={0.18 + intensity * 0.28} />
          </linearGradient>
          <linearGradient id="nexiumWaveGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.14 + intensity * 0.24} />
            <stop offset="100%" stopColor="#4C1D95" stopOpacity={0.32 + intensity * 0.35} />
          </linearGradient>
        </defs>

        <path d={wave1Path} fill="url(#nexiumWaveGrad1)" />
        <path d={wave2Path} fill="url(#nexiumWaveGrad2)" />
      </svg>
    </div>
  );
}

export default function App() {
  const [stage, setStage] = useState('opening');
  const [stageAnimKey, setStageAnimKey] = useState(0);

  const [openingPhase, setOpeningPhase] = useState('typing_en');
  const [typedEnTitle, setTypedEnTitle] = useState('');
  const [typedKoTitle, setTypedKoTitle] = useState('');
  const [gaugeProgress, setGaugeProgress] = useState(0);
  const fullEnglishTitle = 'NO-WORRIES';
  const fullKoreanTitle = '노(老) – 걱정';

  const [hcp, setHcp] = useState({
    name: '',
    hospital: '',
    department: '',
  });

  const [estimateSubStage, setEstimateSubStage] = useState('intro');
  const [introStep, setIntroStep] = useState(1);
  const [estimatedShare, setEstimatedShare] = useState(40);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);

  const [revealReady, setRevealReady] = useState(false);

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const bridgeCardRef = useRef(null);

  const [bannerMsg, setBannerMsg] = useState('');

  const showBanner = (msg) => {
    setBannerMsg(msg);
    setTimeout(() => {
      setBannerMsg('');
    }, 2400);
  };

  const transitionToStage = (nextStage) => {
    setStage(nextStage);
    setStageAnimKey((k) => k + 1);
    setTilt({ x: 0, y: 0 });

    if (nextStage === 'estimate') {
      setEstimateSubStage('intro');
      setIntroStep(1);
    }

    if (nextStage === 'reveal') {
      setRevealReady(false);
      setTimeout(() => {
        setRevealReady(true);
      }, 160);
    }
  };

  const runOpeningSequence = () => {
    setOpeningPhase('typing_en');
    setTypedEnTitle('');
    setTypedKoTitle('');
    setGaugeProgress(0);

    let activeInterval = null;
    const timers = [];

    let enIdx = 0;
    activeInterval = setInterval(() => {
      enIdx += 1;
      setTypedEnTitle(fullEnglishTitle.slice(0, enIdx));
      setGaugeProgress(Math.min(34, Math.round((enIdx / fullEnglishTitle.length) * 34)));
      if (enIdx >= fullEnglishTitle.length) {
        clearInterval(activeInterval);
      }
    }, 105);

    const t1 = setTimeout(() => {
      if (activeInterval) clearInterval(activeInterval);
      setOpeningPhase('typing_ko');
      let koIdx = 0;
      activeInterval = setInterval(() => {
        koIdx += 1;
        setTypedKoTitle(fullKoreanTitle.slice(0, koIdx));
        setGaugeProgress(
          34 + Math.min(34, Math.round((koIdx / fullKoreanTitle.length) * 34))
        );
        if (koIdx >= fullKoreanTitle.length) {
          clearInterval(activeInterval);
        }
      }, 130);
    }, 1800);
    timers.push(t1);

    const t2 = setTimeout(() => {
      if (activeInterval) clearInterval(activeInterval);
      setOpeningPhase('logo_nexium');
      setGaugeProgress(100);
    }, 3700);
    timers.push(t2);

    return () => {
      if (activeInterval) clearInterval(activeInterval);
      timers.forEach((id) => clearTimeout(id));
    };
  };

  useEffect(() => {
    if (stage === 'opening') {
      const cleanup = runOpeningSequence();
      return cleanup;
    }
  }, [stage, stageAnimKey]);

  useEffect(() => {
    if (stage !== 'estimate' || estimateSubStage !== 'intro') return;

    setIntroStep(1);
    const t1 = setTimeout(() => {
      setIntroStep(2);
    }, 1500);

    const t2 = setTimeout(() => {
      setIntroStep(3);
    }, 3200);

    const t3 = setTimeout(() => {
      setEstimateSubStage('slider');
    }, 5000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [stage, estimateSubStage, stageAnimKey]);

  const handleQuickDemo = () => {
    setHcp({
      name: '박서준',
      hospital: '메디플렉스 서울내과의원',
      department: '소화기내과',
    });
    setEstimatedShare(42);
    showBanner('데모 HCP 정보가 자동 입력되었습니다.');
  };

  const handleCompleteInfoForm = (e) => {
    if (e) e.preventDefault();
    if (!hcp.name.trim()) {
      showBanner('성함을 입력해주세요.');
      return;
    }
    if (!hcp.hospital.trim()) {
      showBanner('소속의료기관명을 입력해주세요.');
      return;
    }
    if (!hcp.department.trim()) {
      showBanner('진료과 를 입력해주세요.');
      return;
    }
    transitionToStage('estimate');
  };

  const animatedClaimShare = useAnimatedNumber(
    MARKET_DATA_2026.claimShare,
    revealReady,
    1150
  );
  const animatedVolumeShare = useAnimatedNumber(
    MARKET_DATA_2026.volumeShare,
    revealReady,
    1350
  );

  const claimGap = MARKET_DATA_2026.claimShare - estimatedShare;
  const volumeGap = MARKET_DATA_2026.volumeShare - estimatedShare;

  const handleCardPointerMove = (e) => {
    if (!bridgeCardRef.current) return;
    const rect = bridgeCardRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const normX = (clientX - rect.left) / rect.width - 0.5;
    const normY = (clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: -(normY * 14),
      y: normX * 14,
    });
  };

  const handleCardPointerLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const handleResetAll = () => {
    setHcp({ name: '', hospital: '', department: '' });
    setEstimatedShare(40);
    setRevealReady(false);
    transitionToStage('opening');
  };

  const stepNumberMap = {
    info: 1,
    estimate: 2,
    reveal: 3,
    bridge: 4,
  };
  const currentStepNum = stepNumberMap[stage] || 0;

  return (
    <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-0 sm:p-4 font-sans text-slate-900 antialiased select-none overflow-x-hidden">
      <style>{`
        @keyframes subTextFlyIn {
          0% {
            opacity: 0;
            transform: translate3d(72px, -36px, 0) scale(0.75) rotate(6deg);
            filter: blur(8px);
          }
          62% {
            opacity: 1;
            transform: translate3d(-6px, 3px, 0) scale(1.05) rotate(-1deg);
            filter: blur(0px);
          }
          82% {
            transform: translate3d(2px, -1px, 0) scale(0.99) rotate(0deg);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1) rotate(0deg);
            filter: blur(0px);
          }
        }

        @keyframes subPillSlam {
          0% {
            opacity: 0;
            transform: translateY(-28px) scale(1.18);
            filter: blur(6px);
          }
          65% {
            opacity: 1;
            transform: translateY(3px) scale(0.97);
            filter: blur(0px);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0px);
          }
        }

        @keyframes logoImpactReveal {
          0% {
            opacity: 0;
            transform: scale(0.45) translateY(36px) rotateX(18deg);
            filter: blur(12px);
          }
          55% {
            opacity: 1;
            transform: scale(1.08) translateY(-6px) rotateX(0deg);
            filter: blur(0px);
          }
          78% {
            transform: scale(0.97) translateY(2px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
            filter: blur(0px);
          }
        }

        @keyframes logoGlowPulse {
          0%, 100% {
            box-shadow: 0 18px 46px rgba(109, 40, 217, 0.24), 0 0 0 0 rgba(124, 58, 237, 0.22);
          }
          50% {
            box-shadow: 0 22px 58px rgba(109, 40, 217, 0.38), 0 0 0 12px rgba(124, 58, 237, 0);
          }
        }

        @keyframes introLineReveal {
          0% {
            opacity: 0;
            transform: translateY(18px) scale(0.97);
            filter: blur(4px);
          }
          18% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
          82% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-14px) scale(1.01);
            filter: blur(4px);
          }
        }

        @keyframes calloutSweep {
          0% {
            transform: translateX(-120%) skewX(-20deg);
          }
          100% {
            transform: translateX(260%) skewX(-20deg);
          }
        }

        @keyframes slideFromRight {
          0% {
            opacity: 0;
            transform: translateX(34px);
          }
          100% {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes badgeBounce {
          0% {
            opacity: 0;
            transform: scale(0.55) translateY(12px);
          }
          60% {
            opacity: 1;
            transform: scale(1.08) translateY(-3px);
          }
          80% {
            transform: scale(0.97) translateY(1px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        .anim-sub-flyin {
          animation: subTextFlyIn 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .anim-sub-pill-slam {
          animation: subPillSlam 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .anim-logo-impact {
          animation: logoImpactReveal 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.16s both;
        }

        .anim-logo-glow {
          animation: logoGlowPulse 2.6s ease-in-out infinite;
        }

        .anim-intro-line {
          animation: introLineReveal 1.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .anim-callout-sweep {
          animation: calloutSweep 2.8s ease-in-out infinite;
        }

        .anim-slide-next {
          animation: slideFromRight 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .anim-badge-bounce {
          animation: badgeBounce 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }

        .nexium-range {
          -webkit-appearance: none;
          appearance: none;
          background: transparent;
          cursor: pointer;
        }

        .nexium-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 30px;
          height: 30px;
          border-radius: 9999px;
          background: #ffffff;
          border: 4px solid #5B21B6;
          box-shadow: 0 6px 18px rgba(91, 33, 182, 0.42);
          transition: transform 0.14s ease, box-shadow 0.14s ease;
        }

        .nexium-range::-webkit-slider-thumb:hover,
        .nexium-range:active::-webkit-slider-thumb {
          transform: scale(1.16);
          box-shadow: 0 8px 24px rgba(109, 40, 217, 0.58);
        }

        .nexium-range::-moz-range-thumb {
          width: 30px;
          height: 30px;
          border-radius: 9999px;
          background: #ffffff;
          border: 4px solid #5B21B6;
          box-shadow: 0 6px 18px rgba(91, 33, 182, 0.42);
          transition: transform 0.14s ease;
        }
      `}</style>

      <div
        className={`relative w-full max-w-[440px] min-h-screen sm:min-h-[780px] sm:h-[820px] sm:max-h-[92vh] sm:rounded-[2.4rem] sm:border-[6px] sm:border-slate-800 shadow-[0_25px_80px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col justify-between transition-colors duration-500 ${
          stage === 'opening' ? 'bg-white' : 'bg-[#F8F7FC]'
        }`}
      >
        {bannerMsg && (
          <div className="absolute top-16 inset-x-5 z-50 rounded-2xl bg-slate-900/95 text-white text-xs font-semibold px-4 py-3 text-center shadow-xl backdrop-blur-md anim-badge-bounce">
            {bannerMsg}
          </div>
        )}

        {stage === 'opening' && (
          <div
            key={`opening-${stageAnimKey}`}
            className="relative flex-1 w-full bg-white flex flex-col items-center justify-between px-7 py-10"
          >
            <div className="w-full flex items-center justify-between text-[11px] font-bold tracking-[0.18em] text-slate-400 uppercase">
              <span>2027 CAMPAIGN OPENING</span>
              <span>A2B2 INSIGHT</span>
            </div>

            <div className="relative flex-1 w-full flex flex-col items-center justify-center text-center">
              {openingPhase === 'typing_en' && (
                <div className="flex flex-col items-center">
                  <div className="text-4xl sm:text-[42px] font-black tracking-[0.08em] text-slate-900 flex items-center">
                    <span>{typedEnTitle}</span>
                    <span className="inline-block w-[3px] h-9 bg-violet-700 ml-1.5 animate-pulse" />
                  </div>
                </div>
              )}

              {openingPhase === 'typing_ko' && (
                <div className="flex flex-col items-center">
                  <span className="anim-sub-flyin inline-block px-3.5 py-1 rounded-full bg-violet-50 border border-violet-200/80 text-xs sm:text-sm font-extrabold tracking-[0.12em] text-violet-700 mb-3.5 shadow-sm">
                    고령 환자에게 특히 중요한 안전!
                  </span>
                  <div className="text-5xl sm:text-[54px] font-black tracking-tight text-slate-950 flex items-center">
                    <span>{typedKoTitle}</span>
                    <span className="inline-block w-[3.5px] h-11 bg-violet-700 ml-1.5 animate-pulse" />
                  </div>
                </div>
              )}

              {openingPhase === 'logo_nexium' && (
                <div className="flex flex-col items-center" style={{ perspective: '900px' }}>
                  <span className="anim-sub-pill-slam px-4 py-1.5 rounded-full bg-violet-100/90 border border-violet-300 text-violet-900 text-xs sm:text-sm font-black tracking-tight mb-5 shadow-sm">
                    고령 환자 장기 처방의 최적의 선택
                  </span>

                  <div className="anim-logo-impact anim-logo-glow relative overflow-hidden px-10 py-7 rounded-[2rem] bg-gradient-to-br from-[#2B1055] via-[#4C1D95] to-[#6D28D9] text-white border border-violet-300/45 flex flex-col items-center">
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent anim-callout-sweep" />
                    <span className="relative z-10 text-[10px] font-bold tracking-[0.28em] text-violet-200/90 uppercase mb-1">
                      NEXIUM® · ESOMEPRAZOLE
                    </span>
                    <div className="relative z-10 text-5xl sm:text-[58px] font-black tracking-tight leading-none text-white drop-shadow">
                      넥시움
                    </div>
                    <div className="relative z-10 mt-2.5 h-1 w-14 rounded-full bg-gradient-to-r from-amber-300 via-violet-200 to-amber-300 opacity-95" />
                  </div>
                </div>
              )}
            </div>

            <div className="w-full space-y-4">
              <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-700 via-purple-600 to-indigo-600 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${gaugeProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={runOpeningSequence}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 text-xs font-extrabold transition"
                >
                  <span>↻</span>
                  <span>다시 재생</span>
                </button>

                <button
                  type="button"
                  onClick={() => transitionToStage('info')}
                  className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-700 hover:brightness-105 active:scale-95 text-white text-sm font-extrabold shadow-lg shadow-violet-700/25 transition"
                >
                  다음단계로 →
                </button>
              </div>
            </div>
          </div>
        )}

        {stage !== 'opening' && (
          <header className="relative z-20 px-6 pt-5 pb-2.5 bg-[#F8F7FC]/90 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={handleResetAll}
                className="flex items-center gap-2 text-left group"
              >
                <span className="w-2 h-2 rounded-full bg-violet-700 group-hover:scale-125 transition-transform" />
                <span className="text-xs font-black tracking-tight text-slate-900">
                  노(老)걱정 넥시움
                </span>
                <span className="text-[10px] font-semibold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">
                  No-Worries
                </span>
              </button>

              <div className="flex items-center gap-2">
                {stage === 'info' && (
                  <button
                    type="button"
                    onClick={handleQuickDemo}
                    className="px-2.5 py-1 rounded-lg bg-violet-100 hover:bg-violet-200 active:scale-95 text-violet-800 text-[11px] font-extrabold transition"
                  >
                    ⚡ 데모 자동입력
                  </button>
                )}
                <span className="text-[11px] font-extrabold text-slate-500">
                  {currentStepNum} / 4
                </span>
              </div>
            </div>

            <div className="w-full h-1 bg-slate-200/90 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-700 to-indigo-600 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${(currentStepNum / 4) * 100}%` }}
              />
            </div>
          </header>
        )}

        {stage === 'info' && (
          <form
            key={`info-${stageAnimKey}`}
            onSubmit={handleCompleteInfoForm}
            className="relative z-10 flex-1 flex flex-col justify-between px-6 py-4 overflow-y-auto anim-slide-next"
          >
            <div className="space-y-4">
              <div>
                <span className="inline-block text-[11px] font-extrabold text-violet-700 bg-violet-100 px-2.5 py-1 rounded-md mb-2">
                  HCP 정보 입력
                </span>
                <h2 className="text-xl sm:text-[23px] font-black text-slate-950 leading-snug">
                  참여 선생님 정보를
                  <br />
                  입력해 주세요
                </h2>
                <p className="text-xs text-slate-500 mt-1.5">
                  입력해주신 정보는 캠페인 결과리포트에만 활용이 됩니다.
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label
                    htmlFor="hcp-name-input"
                    className="block text-xs font-extrabold text-slate-700 mb-1.5"
                  >
                    성함
                  </label>
                  <input
                    id="hcp-name-input"
                    type="text"
                    placeholder="성함을 입력해주세요"
                    value={hcp.name}
                    onChange={(e) => setHcp({ ...hcp, name: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border-2 border-slate-200 focus:border-violet-700 focus:outline-none text-sm font-bold text-slate-900 placeholder:text-slate-300 placeholder:font-medium shadow-sm transition"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hcp-hospital-input"
                    className="block text-xs font-extrabold text-slate-700 mb-1.5"
                  >
                    소속의료기관
                  </label>
                  <input
                    id="hcp-hospital-input"
                    type="text"
                    placeholder="소속의료기관명을 입력해주세요"
                    value={hcp.hospital}
                    onChange={(e) => setHcp({ ...hcp, hospital: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border-2 border-slate-200 focus:border-violet-700 focus:outline-none text-sm font-bold text-slate-900 placeholder:text-slate-300 placeholder:font-medium shadow-sm transition"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hcp-dept-input"
                    className="block text-xs font-extrabold text-slate-700 mb-1.5"
                  >
                    진료과
                  </label>
                  <input
                    id="hcp-dept-input"
                    type="text"
                    placeholder="진료과 를 입력해주세요"
                    value={hcp.department}
                    onChange={(e) => setHcp({ ...hcp, department: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border-2 border-slate-200 focus:border-violet-700 focus:outline-none text-sm font-bold text-slate-900 placeholder:text-slate-300 placeholder:font-medium shadow-sm transition"
                  />
                </div>
              </div>
            </div>

            <div className="pt-5 pb-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => transitionToStage('opening')}
                className="px-4 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 active:scale-95 transition"
              >
                이전
              </button>

              <button
                type="submit"
                className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-700 hover:brightness-105 active:scale-[0.98] text-white font-extrabold text-sm sm:text-base shadow-lg shadow-violet-700/25 transition"
              >
                입력 완료 &amp; 다음단계로 →
              </button>
            </div>
          </form>
        )}

        {stage === 'estimate' && estimateSubStage === 'intro' && (
          <main
            key={`estimate-intro-${stageAnimKey}`}
            className="relative z-10 flex-1 flex flex-col items-center justify-center px-7 text-center bg-gradient-to-b from-[#F8F7FC] via-white to-violet-50/70"
          >
            <div className="absolute top-6 flex items-center gap-2">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    introStep === step ? 'w-7 bg-violet-700' : 'w-2 bg-slate-300'
                  }`}
                />
              ))}
            </div>

            <div className="w-full max-w-[340px] min-h-[160px] flex items-center justify-center">
              {introStep === 1 && (
                <div key="intro-1" className="anim-intro-line space-y-2">
                  <span className="inline-block text-xs font-extrabold tracking-widest text-violet-600 uppercase">
                    WELCOME
                  </span>
                  <h2 className="text-2xl sm:text-[28px] font-black text-slate-950 leading-snug">
                    안녕하세요{' '}
                    <span className="text-violet-700 underline decoration-violet-200 decoration-4 underline-offset-4">
                      {hcp.name.trim() || '선생'}
                    </span>{' '}
                    선생님,
                  </h2>
                </div>
              )}

              {introStep === 2 && (
                <div key="intro-2" className="anim-intro-line space-y-2.5">
                  <span className="inline-block px-3 py-1 rounded-full bg-violet-100 text-violet-800 text-[11px] font-extrabold">
                    노(老)-걱정, NO-WORRIES
                  </span>
                  <h2 className="text-xl sm:text-[23px] font-black text-slate-950 leading-snug">
                    <span className="block">노(老)-걱정, NO-WORRIES</span>
                    <span className="block">캠페인에 참여해주셔서</span>
                    <span className="block">감사합니다.</span>
                  </h2>
                </div>
              )}

              {introStep === 3 && (
                <div key="intro-3" className="anim-intro-line space-y-2">
                  <span className="inline-block text-xs font-extrabold tracking-wider text-indigo-600">
                    MARKET INSIGHT QUIZ
                  </span>
                  <h2 className="text-xl sm:text-[23px] font-black text-slate-950 leading-snug">
                    <span className="block">PPI, P-CAB 처방은</span>
                    <span className="block">연령별로 어떻게</span>
                    <span className="block">이뤄지고 있을까요?</span>
                  </h2>
                </div>
              )}
            </div>
          </main>
        )}

        {stage === 'estimate' && estimateSubStage === 'slider' && (
          <main
            key={`estimate-slider-${stageAnimKey}`}
            className="relative z-10 flex-1 flex flex-col justify-between px-6 py-4 anim-slide-next"
          >
            <ReactiveWaveCanvas percentage={estimatedShare} />

            <div className="relative z-10">
              <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                <span className="px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 text-[11px] font-extrabold">
                  A2B2 (PPI · P-CAB) 인식조사
                </span>
                {hcp.name && (
                  <span className="px-2.5 py-1 rounded-full bg-white/85 border border-slate-200 text-slate-700 text-[11px] font-bold">
                    {hcp.name} 선생님 ({hcp.department || '진료과'})
                  </span>
                )}
              </div>

              <h2 className="text-[19px] sm:text-[20px] font-black text-slate-950 leading-snug tracking-tight">
                <span className="block">원외처방 시장에서</span>
                <span className="block">
                  <span className="text-violet-700 underline decoration-violet-300 decoration-4 underline-offset-4">
                    60세 이상 고령환자
                  </span>
                  가 차지하는
                </span>
                <span className="block">비중이 어느정도라고 보시나요?</span>
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-1.5 leading-relaxed">
                <span className="block">슬라이더를 좌우로 드래그하면 파동의 움직임과 강도가</span>
                <span className="block">실시간으로 변합니다.</span>
              </p>
            </div>

            <div className="relative z-10 my-auto py-4">
              <div className="rounded-3xl bg-white/90 backdrop-blur-md border border-violet-200/80 p-6 shadow-xl shadow-violet-950/10">
                <div className="flex items-end justify-between mb-4">
                  <div>
                    <span className="text-xs font-extrabold tracking-tight text-violet-700 block">
                      60+ 환자 처방비중
                    </span>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5">
                      {hcp.name.trim() || 'XXX'} 선생님 의 예측 비율
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className="text-5xl font-black text-violet-800 tabular-nums tracking-tight transition-transform duration-150 inline-block"
                      style={{
                        transform: isDraggingSlider ? 'scale(1.08)' : 'scale(1)',
                      }}
                    >
                      {estimatedShare}
                    </span>
                    <span className="text-xl font-extrabold text-violet-600 ml-1">%</span>
                  </div>
                </div>

                <div className="relative flex items-center h-9">
                  <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 rounded-full transition-all duration-75"
                      style={{ width: `${estimatedShare}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={estimatedShare}
                    onMouseDown={() => setIsDraggingSlider(true)}
                    onMouseUp={() => setIsDraggingSlider(false)}
                    onTouchStart={() => setIsDraggingSlider(true)}
                    onTouchEnd={() => setIsDraggingSlider(false)}
                    onChange={(e) => setEstimatedShare(Number(e.target.value))}
                    aria-label="60세 이상 고령환자 처방 비중 예상 슬라이더"
                    className="nexium-range absolute inset-0 w-full h-full z-10"
                  />
                </div>

                <div className="flex justify-between text-[11px] font-bold text-slate-400 mt-1">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-2 pb-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => transitionToStage('info')}
                className="px-4 py-4 rounded-2xl bg-white/90 border border-slate-200 text-slate-700 font-bold text-sm hover:bg-white active:scale-95 transition"
              >
                이전
              </button>
              <button
                type="button"
                onClick={() => transitionToStage('reveal')}
                className="flex-1 py-4 px-5 rounded-2xl bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-700 hover:brightness-105 active:scale-[0.98] text-white font-extrabold text-sm sm:text-base shadow-xl shadow-violet-800/30 transition"
              >
                실제 원외처방 Data 확인하기 →
              </button>
            </div>
          </main>
        )}

        {stage === 'reveal' && (
          <main
            key={`reveal-${stageAnimKey}`}
            className="relative z-10 flex-1 flex flex-col justify-between px-6 py-4 overflow-y-auto anim-slide-next"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold text-violet-700 uppercase tracking-wider">
                    2026 A2B2 원외처방 실제 분석
                  </span>
                  <h2 className="text-[17px] sm:text-[18px] font-black text-slate-950 leading-tight tracking-tight mt-0.5 whitespace-nowrap">
                    60세 이상 고령 환자 실제 처방비중
                  </h2>
                </div>

                <div className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-50 border-2 border-amber-400 text-right shadow-sm">
                  <div className="text-[10px] font-extrabold text-amber-700">
                    📌 내 예상 마커
                  </div>
                  <div className="text-sm font-black text-amber-900 tabular-nums">
                    {estimatedShare}%
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold text-slate-800">
                      ① 60세 이상 처방건수 비중
                    </div>
                    <div className="text-[11px] text-slate-400">
                      총 원외처방 건수 기준 (예상 {estimatedShare}%)
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-violet-800 tabular-nums">
                      {animatedClaimShare}%
                    </span>
                  </div>
                </div>

                <div className="relative w-full h-5 rounded-xl bg-slate-100 overflow-visible">
                  <div
                    className="h-full rounded-xl bg-gradient-to-r from-violet-700 to-purple-600 transition-all duration-1000 ease-out flex items-center justify-end pr-2"
                    style={{
                      width: revealReady ? `${MARKET_DATA_2026.claimShare}%` : '0%',
                    }}
                  >
                    <span className="text-[10px] font-extrabold text-white/95">
                      2026 실제
                    </span>
                  </div>

                  <div
                    className="absolute -top-1.5 -bottom-1.5 w-1 bg-amber-500 rounded-full z-10 transition-all duration-500"
                    style={{ left: `calc(${Math.min(Math.max(estimatedShare, 2), 98)}% - 2px)` }}
                    title={`선생님 예상: ${estimatedShare}%`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white block -ml-[3px] -mt-1" />
                  </div>
                </div>

                <div className="flex justify-end">
                  <span className="anim-badge-bounce inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 text-[11px] font-black">
                    {claimGap > 0
                      ? `예상보다 +${claimGap}%p 높음`
                      : claimGap < 0
                      ? `예상보다 ${claimGap}%p 낮음`
                      : '예상과 정확히 일치!'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-violet-200 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">
                      ② 60세 이상 처방량 비중
                    </div>
                    <div className="text-[11px] text-slate-400">
                      총 원외처방량 기준 (예상 {estimatedShare}%)
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-indigo-700 tabular-nums">
                      {animatedVolumeShare}%
                    </span>
                  </div>
                </div>

                <div className="relative w-full h-5 rounded-xl bg-slate-100 overflow-visible">
                  <div
                    className="h-full rounded-xl bg-gradient-to-r from-indigo-700 via-violet-700 to-purple-600 transition-all duration-1200 ease-out flex items-center justify-end pr-2"
                    style={{
                      width: revealReady ? `${MARKET_DATA_2026.volumeShare}%` : '0%',
                    }}
                  >
                    <span className="text-[10px] font-extrabold text-white/95">
                      2026 실제
                    </span>
                  </div>

                  <div
                    className="absolute -top-1.5 -bottom-1.5 w-1 bg-amber-500 rounded-full z-10 transition-all duration-500"
                    style={{ left: `calc(${Math.min(Math.max(estimatedShare, 2), 98)}% - 2px)` }}
                    title={`선생님 예상: ${estimatedShare}%`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white block -ml-[3px] -mt-1" />
                  </div>
                </div>

                <div className="flex justify-end">
                  <span
                    className="anim-badge-bounce inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black"
                    style={{ animationDelay: '0.15s' }}
                  >
                    {volumeGap > 0
                      ? `예상보다 +${volumeGap}%p 높음`
                      : volumeGap < 0
                      ? `예상보다 ${volumeGap}%p 낮음`
                      : '예상과 정확히 일치!'}
                  </span>
                </div>
              </div>

              <div
                className="anim-badge-bounce relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-[#1E103C] via-[#31176B] to-[#231955] text-white border border-violet-400/50 shadow-lg shadow-violet-950/25"
                style={{ animationDelay: '0.28s' }}
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent anim-callout-sweep" />

                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[11px] font-black tracking-wide">
                      KEY FACT
                    </span>
                    <span className="text-xs font-extrabold text-amber-300">
                      처방건수 52%, 처방량 68%
                    </span>
                  </div>
                  <p className="text-[15px] sm:text-[16px] font-extrabold leading-[1.65] text-white break-keep">
                    <span className="block">즉, PPI, P-CAB 시장은</span>
                    <span className="block">
                      <span className="bg-violet-500/45 text-white px-1.5 py-0.5 rounded font-black underline decoration-amber-300 decoration-2 underline-offset-4">
                        절반이상 고령환자에게 처방되고있고,
                      </span>
                    </span>
                    <span className="block">
                      <span className="bg-indigo-500/50 text-amber-200 px-1.5 py-0.5 rounded font-black">
                        특히, 장기처방 비율이 높게 나타났습니다.
                      </span>
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 pb-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => transitionToStage('estimate')}
                className="px-4 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 active:scale-95 transition"
              >
                다시 예측
              </button>
              <button
                type="button"
                onClick={() => transitionToStage('bridge')}
                className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-700 hover:brightness-105 active:scale-[0.98] text-white font-extrabold text-sm sm:text-base shadow-lg shadow-violet-800/25 transition"
              >
                마지막 페이지로 →
              </button>
            </div>
          </main>
        )}

        {stage === 'bridge' && (
          <main
            key={`bridge-${stageAnimKey}`}
            className="relative z-10 flex-1 flex flex-col justify-between px-6 py-4 overflow-y-auto anim-slide-next"
          >
            <div
              className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-violet-300/35 blur-2xl transition-transform duration-200"
              style={{
                transform: `translate3d(${tilt.y * 1.4}px, ${tilt.x * -1.4}px, 0)`,
              }}
            />
            <div
              className="pointer-events-none absolute bottom-16 -left-12 w-48 h-48 rounded-full bg-indigo-300/30 blur-2xl transition-transform duration-200"
              style={{
                transform: `translate3d(${tilt.y * -1.2}px, ${tilt.x * 1.2}px, 0)`,
              }}
            />

            <div
              ref={bridgeCardRef}
              onMouseMove={handleCardPointerMove}
              onMouseLeave={handleCardPointerLeave}
              onTouchMove={handleCardPointerMove}
              onTouchEnd={handleCardPointerLeave}
              style={{
                perspective: '1000px',
              }}
              className="relative z-10 my-auto py-1"
            >
              <div
                style={{
                  transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                  transformStyle: 'preserve-3d',
                }}
                className="rounded-[2.1rem] bg-gradient-to-br from-[#160B2E] via-[#2B125E] to-[#1E1B4B] text-white px-6 py-9 shadow-2xl border border-violet-300/30 transition-transform duration-150 ease-out flex flex-col items-center text-center"
              >
                <div style={{ transform: 'translateZ(20px)' }} className="mb-6">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 border border-violet-300/30 text-violet-200 text-[11px] font-extrabold tracking-[0.14em] uppercase">
                    NEXIUM 2027 CAMPAIGN
                  </span>
                </div>

                <div style={{ transform: 'translateZ(34px)' }} className="space-y-2.5">
                  <p className="text-base sm:text-lg font-bold text-violet-200 tracking-tight leading-snug">
                    <span className="block">넥시움은 선생님의</span>
                    <span className="block text-white font-black underline decoration-amber-300 decoration-2 underline-offset-4">
                      걱정을 덜어드립니다.
                    </span>
                  </p>
                </div>

                <div
                  style={{ transform: 'translateZ(24px)' }}
                  className="w-16 h-1 rounded-full bg-gradient-to-r from-violet-400 via-amber-300 to-indigo-400 my-7"
                />

                <div
                  style={{ transform: 'translateZ(38px)' }}
                  className="w-full py-4 px-4 rounded-2xl bg-white/10 backdrop-blur-md border border-amber-300/35 shadow-lg"
                >
                  <div className="text-lg sm:text-xl font-black tracking-tight text-amber-300 leading-snug">
                    <span className="block">노(老)-걱정, NO-WORRIES</span>
                    <span className="block">넥시움!</span>
                  </div>
                </div>

                <p
                  style={{ transform: 'translateZ(22px)' }}
                  className="mt-7 text-sm sm:text-base font-bold text-slate-200 tracking-tight"
                >
                  다음 회차에서 인사드리겠습니다.
                </p>

                {(hcp.name || hcp.hospital) && (
                  <div
                    style={{ transform: 'translateZ(14px)' }}
                    className="mt-6 pt-4 w-full border-t border-white/15 flex items-center justify-between text-[11px] text-slate-300"
                  >
                    <span>
                      참여: <strong className="text-white">{hcp.name || '선생님'}</strong>
                      {hcp.hospital ? ` · ${hcp.hospital}` : ''}
                    </span>
                    <span className="text-violet-300 font-bold">
                      {hcp.department || '진료과'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="relative z-10 pt-3 pb-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => transitionToStage('reveal')}
                className="px-4 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 active:scale-95 transition"
              >
                데이터 보기
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="flex-1 py-3.5 px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-extrabold text-sm sm:text-base shadow-lg transition flex items-center justify-center gap-2"
              >
                <span>↻</span>
                <span>처음으로 돌아가기</span>
              </button>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}