import React from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, G } from 'react-native-svg';

export function StudyBanner({ eyebrow, title, detail, children }: {
  eyebrow: string; title: string; detail?: string; children?: React.ReactNode;
}) {
  const { width, fontScale } = useWindowDimensions();
  const illustrated = width >= 355 && fontScale <= 1.2;
  const size = width < 430 ? 84 : 112;
  return <View style={{ backgroundColor: '#172D54', borderRadius: 24, padding: 20, gap: 16, overflow: 'hidden' }}>
    <View pointerEvents="none" style={{position:'absolute', right:-75, top:-95, height:250, width:250, borderRadius:125, backgroundColor:'#203B69'}} />
    <View style={{flexDirection:'row', alignItems:'center', gap:10}}>
      <View style={{flex:1, gap:6}}>
        <Text style={{fontSize:11, letterSpacing:1.2, fontWeight:'800', color:'#FFC191', textTransform:'uppercase'}}>{eyebrow}</Text>
        <Text accessibilityRole="header" style={{fontSize:23, letterSpacing:-0.5, fontWeight:'800', color:'#FFFFFF'}}>{title}</Text>
        {detail ? <Text style={{fontSize:14,lineHeight:21,color:'#DFEAFE'}}>{detail}</Text> : null}
      </View>
      {illustrated ? <Svg width={size} height={size} viewBox="0 0 120 120" accessible={false}>
        <Circle cx="60" cy="62" r="48" fill="#315389"/>
        <G rotation="-10" origin="60,65">
          <Path d="M13 55 Q37 47 60 62 Q83 47 107 55 V98 Q84 91 60 104 Q36 91 13 98Z" fill="#FF853E"/>
          <Path d="M17 49 Q40 43 60 57 L60 98 Q39 85 17 91Z" fill="#FFFFFF"/>
          <Path d="M103 49 Q80 43 60 57 L60 98 Q81 85 103 91Z" fill="#C4DCF9"/>
          <Path d="M25 60 Q40 57 52 65 M25 69 Q40 66 52 74 M25 78 Q40 75 52 83 M68 66 Q79 58 95 60 M68 75 Q79 67 95 69" stroke="#7198C4" strokeWidth="3" strokeLinecap="round" fill="none"/>
          <Path d="M82 48 L92 46 V79 L87 75 L82 81Z" fill="#FF8847"/>
        </G>
        <Path d="M53 5 Q56 26 74 28 Q56 31 53 50 Q49 31 31 28 Q49 25 53 5" fill="#FFAB62"/>
        <Path d="M87 8 L90 18 L100 21 L90 24 L87 34 L84 24 L74 21 L84 18Z" fill="#FFF1C6"/>
        <Circle cx="19" cy="36" r="4" fill="#80E1D3"/>
      </Svg> : null}
    </View>
    {children}
  </View>;
}
