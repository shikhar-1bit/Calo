import React from 'react';
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

export function CaloWidgetUI({ data }) {
  const { remaining, eatenPct, carbsPct, proteinPct, isDark } = data;

  const svgSize = 220;
  const center = svgSize / 2;
  const strokeW = 17;
  const ringRadius0 = 100;
  const ringRadius1 = 80;
  const ringRadius2 = 60;
  const ringRadius3 = 40;
  const circ0 = 2 * Math.PI * ringRadius0;
  const circ1 = 2 * Math.PI * ringRadius1;
  const circ2 = 2 * Math.PI * ringRadius2;
  const circ3 = 2 * Math.PI * ringRadius3;

  const getDash = (pct, circ) => circ - Math.min(Math.max(pct, 0), 1) * circ;

  const circlePath = (r) => `M ${center} ${center - r} A ${r} ${r} 0 1 1 ${center} ${center + r} A ${r} ${r} 0 1 1 ${center} ${center - r}`;

  const bgRing = (r, color) => `<path d="${circlePath(r)}" stroke="${color}" stroke-width="${strokeW}" fill="none" />`;
  
  const valRing = (r, color, pct, circ) => {
    if (pct <= 0.01) return '';
    return `<path d="${circlePath(r)}" stroke="${color}" stroke-width="${strokeW}" fill="none" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${getDash(pct, circ)}" />`;
  };

  const bgColors = {
    ring0: 'rgba(255, 149, 0, 0.25)',
    ring1: isDark ? '#3E0A16' : '#FDCFD8',
    ring2: isDark ? '#283D08' : '#E8FDCB',
    ring3: isDark ? '#053540' : '#CFF5FF',
  };

  const svgString = `
    <svg width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}" xmlns="http://www.w3.org/2000/svg">
      ${eatenPct > 1 ? bgRing(ringRadius0, bgColors.ring0) : ''}
      ${bgRing(ringRadius1, bgColors.ring1)}
      ${bgRing(ringRadius2, bgColors.ring2)}
      ${bgRing(ringRadius3, bgColors.ring3)}

      ${valRing(ringRadius1, '#F92A57', eatenPct, circ1)}
      ${eatenPct > 1 ? valRing(ringRadius0, '#FF9500', eatenPct - 1, circ0) : ''}
      ${valRing(ringRadius2, '#A0F522', carbsPct, circ2)}
      ${valRing(ringRadius3, '#13D5FF', proteinPct, circ3)}

      ${eatenPct > 1 ? `<circle cx="${center}" cy="${center - ringRadius0}" r="8.5" fill="${isDark ? '#000000' : '#FFFFFF'}" />` : ''}
      <circle cx="${center}" cy="${center - ringRadius1}" r="8.5" fill="${isDark ? '#000000' : '#FFFFFF'}" />
      <circle cx="${center}" cy="${center - ringRadius2}" r="8.5" fill="${isDark ? '#000000' : '#FFFFFF'}" />
      <circle cx="${center}" cy="${center - ringRadius3}" r="8.5" fill="${isDark ? '#000000' : '#FFFFFF'}" />

      ${eatenPct > 1 ? `
      <g transform="translate(${center - 5}, ${center - ringRadius0 - 5}) scale(0.4166)" stroke="#FF9500" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
      </g>` : ''}
      <g transform="translate(${center - 5}, ${center - ringRadius1 - 5}) scale(0.4166)" stroke="#F92A57" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
      </g>
      <g transform="translate(${center - 5}, ${center - ringRadius2 - 5}) scale(0.4166)" stroke="#A0F522" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M2 22 22 2"/><path d="M3.47 11.53a3.53 3.53 0 0 0 5.66 0l9.4-9.4a3.53 3.53 0 0 0-5.66 0l-9.4 9.4z"/><path d="M7.47 15.53a3.53 3.53 0 0 0 5.66 0l9.4-9.4a3.53 3.53 0 0 0-5.66 0l-9.4 9.4z"/><path d="M11.47 19.53a3.53 3.53 0 0 0 5.66 0l9.4-9.4a3.53 3.53 0 0 0-5.66 0l-9.4 9.4z"/>
      </g>
      <g transform="translate(${center - 5}, ${center - ringRadius3 - 5}) scale(0.4166)" stroke="#13D5FF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M2 15c6.667-6 13.333 0 20-6"/><path d="M9 22c1.798-1.998 2.518-3.995 2.808-5.993"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.808 5.993"/><path d="m17 6-2.5-2.5"/><path d="m14 8-1-1"/><path d="m7 18 2.5 2.5"/><path d="m3.5 14.5.5.5"/><path d="m20 9 .5.5"/><path d="m6.5 12.5 1 1"/><path d="m16.5 10.5 1 1"/><path d="m10 16 1.5 1.5"/>
      </g>
    </svg>
  `;

  const cameraSvg = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" stroke="${isDark ? '#000000' : '#FFFFFF'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="12" cy="13" r="3" stroke="${isDark ? '#000000' : '#FFFFFF'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;

  return (
    <OverlapWidget
      style={{
        width: 'match_parent',
        height: 'match_parent',
      }}
    >
      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          justifyContent: 'center',
          alignItems: 'center',
        }}
        clickAction="OPEN_APP"
        clickActionData={{ deeplink: 'calo://home' }}
      >
        <SvgWidget
          style={{ width: 'match_parent', height: 'match_parent' }}
          svg={svgString}
        />
      </FlexWidget>

      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <FlexWidget
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: isDark ? '#FFFFFF' : '#000000',
            justifyContent: 'center',
            alignItems: 'center',
          }}
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'calo://home/scan' }}
        >
          <SvgWidget style={{ width: 24, height: 24 }} svg={cameraSvg} />
        </FlexWidget>
      </FlexWidget>
    </OverlapWidget>
  );
}
