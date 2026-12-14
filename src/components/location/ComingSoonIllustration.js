/**
 * ComingSoonIllustration
 * Layered animated SVG + React Native visual asset depicting a cheerful Macra
 * delivery partner on a pink-and-white scooter, branded delivery backpack,
 * floating pink location pin, expanding delivery-coverage rings, skyline silhouette,
 * clouds, greenery, and bottom gradient transition.
 */

import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

export default function ComingSoonIllustration({ width = 340, height = 240 }) {
  const [reduceMotion, setReduceMotion] = useState(false);

  const cloudDrift = useRef(new Animated.Value(0)).current;
  const pinFloat = useRef(new Animated.Value(0)).current;
  const ringPulse = useRef(new Animated.Value(0)).current;
  const scooterSlide = useRef(new Animated.Value(24)).current;
  const scooterOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    if (reduceMotion) {
      scooterSlide.setValue(0);
      scooterOpacity.setValue(1);
      return;
    }

    const entrance = Animated.parallel([
      Animated.timing(scooterSlide, {
        toValue: 0,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.timing(scooterOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: useNative,
      }),
    ]);
    entrance.start();

    const cloudLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudDrift, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
        Animated.timing(cloudDrift, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
      ])
    );

    const pinLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pinFloat, {
          toValue: 1,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
        Animated.timing(pinFloat, {
          toValue: 0,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
      ])
    );

    const ringLoop = Animated.loop(
      Animated.timing(ringPulse, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: useNative,
      })
    );

    cloudLoop.start();
    pinLoop.start();
    ringLoop.start();

    return () => {
      cloudLoop.stop();
      pinLoop.stop();
      ringLoop.stop();
    };
  }, [reduceMotion, cloudDrift, pinFloat, ringPulse, scooterSlide, scooterOpacity]);

  const cloudTranslateX = cloudDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-6, 6],
  });
  const pinTranslateY = pinFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });
  const ringScale = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.32],
  });
  const ringOpacity = ringPulse.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.55, 0.2, 0],
  });

  const pinBoxSize = Math.round(height * 0.56);

  return (
    <View style={[styles.root, { width, height }]} pointerEvents="none">
      {/* Background: soft glow, skyline, greenery & ground mound */}
      <Svg width="100%" height="100%" viewBox="0 0 360 250" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="skyGlow" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFBFC" stopOpacity="0" />
            <Stop offset="0.55" stopColor="#FFE9F3" stopOpacity="0.6" />
            <Stop offset="1" stopColor="#FFFBFC" stopOpacity="0.95" />
          </LinearGradient>
          <LinearGradient id="moundGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFDCEE" stopOpacity="0.92" />
            <Stop offset="0.65" stopColor="#FFF0F7" stopOpacity="0.88" />
            <Stop offset="1" stopColor="#FFFBFC" stopOpacity="1" />
          </LinearGradient>
          <LinearGradient id="headlightCone" x1="1" y1="0.5" x2="0" y2="0.5">
            <Stop offset="0" stopColor="#FFF6B3" stopOpacity="0.7" />
            <Stop offset="1" stopColor="#FFF6B3" stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Soft ambient backdrop */}
        <Rect x="0" y="0" width="360" height="250" fill="url(#skyGlow)" />

        {/* Minimal neighbourhood skyline silhouette */}
        <G opacity="0.55" fill="#F2DCE6">
          <Rect x="10" y="135" width="18" height="45" rx="2" />
          <Rect x="32" y="110" width="22" height="70" rx="2" />
          <Rect x="58" y="128" width="16" height="52" rx="2" />
          <Rect x="78" y="96" width="24" height="84" rx="2" />
          <Rect x="106" y="120" width="18" height="60" rx="2" />
          <Rect x="130" y="102" width="26" height="78" rx="3" />
          <Rect x="196" y="114" width="20" height="66" rx="2" />
          <Rect x="220" y="92" width="28" height="88" rx="3" />
          <Rect x="252" y="118" width="20" height="62" rx="2" />
          <Rect x="276" y="98" width="26" height="82" rx="3" />
          <Rect x="306" y="110" width="22" height="70" rx="2" />
          <Rect x="332" y="132" width="20" height="48" rx="2" />
        </G>

        {/* Soft pink hill / ground mound */}
        <Path
          d="M 0 185 Q 180 142 360 185 L 360 250 L 0 250 Z"
          fill="url(#moundGrad)"
        />

        {/* Fresh greenery bushes */}
        <G>
          <Ellipse cx="36" cy="186" rx="18" ry="12" fill="#8CC63F" />
          <Ellipse cx="58" cy="182" rx="22" ry="16" fill="#7AB833" />
          <Ellipse cx="82" cy="188" rx="15" ry="10" fill="#9FD455" />
          <Ellipse cx="288" cy="188" rx="17" ry="12" fill="#8CC63F" />
          <Ellipse cx="312" cy="183" rx="21" ry="15" fill="#7AB833" />
          <Ellipse cx="334" cy="190" rx="14" ry="10" fill="#9FD455" />
        </G>
      </Svg>

      {/* Subtle floating clouds */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: cloudTranslateX }] },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 360 250">
          <G fill="#FFE3F0" opacity="0.9">
            <Ellipse cx="58" cy="54" rx="22" ry="9" />
            <Circle cx="52" cy="48" r="10" />
            <Circle cx="65" cy="49" r="8" />
            <Ellipse cx="305" cy="48" rx="24" ry="9" />
            <Circle cx="298" cy="42" r="10" />
            <Circle cx="313" cy="44" r="8" />
          </G>
        </Svg>
      </Animated.View>

      {/* Left-upper map base + expanding coverage rings + floating pink pin */}
      <View
        style={[
          styles.pinZone,
          {
            left: width * 0.08,
            top: height * 0.12,
            width: pinBoxSize,
            height: pinBoxSize,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: pinBoxSize * 0.78,
              height: pinBoxSize * 0.78,
              borderRadius: pinBoxSize * 0.39,
              transform: [{ scale: ringScale }],
              opacity: ringOpacity,
            },
          ]}
        />
        <Svg width={pinBoxSize} height={pinBoxSize} viewBox="0 0 140 140">
          {/* Tilted mini map pad */}
          <Polygon
            points="16,96 68,78 126,96 74,118"
            fill="#FFFFFF"
            stroke="#F4D4E4"
            strokeWidth="2"
          />
          <Path d="M 38 92 L 98 102" stroke="#F8E2ED" strokeWidth="4" strokeLinecap="round" />
          <Path d="M 52 110 L 96 86" stroke="#FCEAF3" strokeWidth="4" strokeLinecap="round" />
          {/* Pin ground shadow */}
          <Ellipse cx="70" cy="96" rx="14" ry="5" fill="#F4B6D2" opacity="0.7" />
          {/* Static subtle coverage ring */}
          <Circle cx="70" cy="54" r="40" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.85" />
          <Circle cx="70" cy="54" r="28" fill="none" stroke="#FFD0E6" strokeWidth="2" opacity="0.75" />
        </Svg>

        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateY: pinTranslateY }] },
          ]}
        >
          <Svg width={pinBoxSize} height={pinBoxSize} viewBox="0 0 140 140">
            <Defs>
              <LinearGradient id="pinBody" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FF5CA3" />
                <Stop offset="0.55" stopColor="#FF2B85" />
                <Stop offset="1" stopColor="#D81668" />
              </LinearGradient>
            </Defs>
            <Path
              d="M70 20 C52 20 38 34 38 52 C38 74 70 96 70 96 C70 96 102 74 102 52 C102 34 88 20 70 20 Z"
              fill="url(#pinBody)"
            />
            <Circle cx="70" cy="51" r="11" fill="#FFFFFF" />
            <Circle cx="55" cy="36" r="4" fill="#FFA4CC" opacity="0.65" />
          </Svg>
        </Animated.View>
      </View>

      {/* Animated cheerful Macra rider on pink & white scooter */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: scooterOpacity,
            transform: [{ translateX: scooterSlide }],
          },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 360 250">
          <Defs>
            <LinearGradient id="scooterPink" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FF4D99" />
              <Stop offset="1" stopColor="#E11B70" />
            </LinearGradient>
            <LinearGradient id="bagPink" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FF3D90" />
              <Stop offset="1" stopColor="#CE1162" />
            </LinearGradient>
          </Defs>

          {/* Ground shadow under scooter */}
          <Ellipse cx="212" cy="222" rx="76" ry="11" fill="#E8B7CE" opacity="0.55" />

          {/* Rear & front wheels */}
          <Circle cx="148" cy="202" r="21" fill="#463E42" />
          <Circle cx="148" cy="202" r="11" fill="#CFD8DC" />
          <Circle cx="148" cy="202" r="5" fill="#90A4AE" />

          <Circle cx="268" cy="202" r="21" fill="#463E42" />
          <Circle cx="268" cy="202" r="11" fill="#CFD8DC" />
          <Circle cx="268" cy="202" r="5" fill="#90A4AE" />

          {/* Headlight glow */}
          <Polygon points="122,146 80,130 80,164" fill="url(#headlightCone)" />

          {/* Scooter rear fender & chassis */}
          <Path
            d="M 218 164 L 288 164 C 296 164 300 176 296 196 L 236 196 C 228 196 220 184 218 164 Z"
            fill="url(#scooterPink)"
          />
          <Path d="M 188 186 L 242 186 L 242 200 L 184 200 Z" fill="#FFF7FA" />
          <Path d="M 156 196 L 210 196 L 204 206 L 152 206 Z" fill="#FF2B85" />

          {/* Front shield + white inner trim + steering column */}
          <Path
            d="M 122 142 C 122 126 146 122 158 134 L 170 194 L 130 194 C 124 176 122 160 122 142 Z"
            fill="url(#scooterPink)"
          />
          <Path
            d="M 148 138 C 156 138 162 146 165 162 L 176 194 L 190 194 L 175 154 C 170 138 158 132 148 138 Z"
            fill="#FFF7FA"
          />

          {/* Scooter seat */}
          <Path
            d="M 196 154 L 254 152 C 260 152 262 162 254 166 L 198 166 C 192 166 192 154 196 154 Z"
            fill="#392631"
          />

          {/* Headlight + mirror */}
          <Circle cx="123" cy="146" r="10" fill="#FFF7D6" stroke="#F6C8D9" strokeWidth="2.5" />
          <Path d="M 152 128 L 146 112" stroke="#5A4B53" strokeWidth="2.5" strokeLinecap="round" />
          <Ellipse cx="144" cy="110" rx="6" ry="4" fill="#463E42" />

          {/* Rider legs & shoe */}
          <Path d="M 212 158 L 196 186 L 205 196 L 226 172 Z" fill="#32282E" />
          <Ellipse cx="201" cy="197" rx="10" ry="5" fill="#231B20" />

          {/* Macra branded delivery backpack on rear rack */}
          <Rect x="242" y="100" width="58" height="58" rx="9" fill="url(#bagPink)" />
          <Path d="M 244 114 L 298 114" stroke="#E01368" strokeWidth="2.5" />
          {/* Leaf + "macra" wordmark on backpack */}
          <Path d="M 271 124 C 268 120 264 120 265 125 C 266 127 269 127 271 124 Z" fill="#FFFFFF" />
          <Path d="M 272 124 C 275 120 279 120 278 125 C 277 127 274 127 272 124 Z" fill="#FFCAE4" />
          <SvgText
            x="271"
            y="141"
            fontSize="11"
            fontWeight="bold"
            fill="#FFFFFF"
            textAnchor="middle"
          >
            macra
          </SvgText>

          {/* Rider torso & jacket */}
          <Path
            d="M 198 112 C 198 106 226 106 232 118 L 234 156 L 198 156 Z"
            fill="#FF2B85"
          />
          <SvgText x="208" y="140" fontSize="11" fontWeight="bold" fill="#FFFFFF">
            m
          </SvgText>
          {/* Rider arm reaching handlebar */}
          <Path
            d="M 204 120 L 172 130"
            stroke="#FF4292"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <Circle cx="169" cy="130" r="5" fill="#F2B89B" />

          {/* Rider head & cheerful face */}
          <Circle cx="212" cy="86" r="17" fill="#F7C5A8" />
          {/* Smile & happy eyes */}
          <Path d="M 202 84 Q 205 80 208 84" stroke="#392631" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <Path d="M 213 84 Q 216 80 219 84" stroke="#392631" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <Path d="M 206 91 Q 211 97 217 91 Z" fill="#FFFFFF" stroke="#D9738E" strokeWidth="1" />

          {/* Pink helmet + 'm' crest */}
          <Path
            d="M 192 84 C 192 64 232 62 234 84 C 234 88 228 90 226 84 C 222 76 198 76 192 84 Z"
            fill="#FF2B85"
          />
          <Path d="M 188 84 L 208 82" stroke="#D81668" strokeWidth="3.5" strokeLinecap="round" />
          <SvgText x="213" y="75" fontSize="10" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
            m
          </SvgText>

          {/* Subtle excitement burst near helmet */}
          <Path d="M 178 68 L 173 59" stroke="#FF2B85" strokeWidth="2.5" strokeLinecap="round" />
          <Path d="M 184 64 L 185 54" stroke="#FF2B85" strokeWidth="2.5" strokeLinecap="round" />
          <Path d="M 173 74 L 165 70" stroke="#FF2B85" strokeWidth="2.5" strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  pinZone: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#FF2B85',
    backgroundColor: 'rgba(255, 202, 228, 0.25)',
  },
});
