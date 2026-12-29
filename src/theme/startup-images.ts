/**
 * The iPhone's opening picture (C336, C352): the still mark on black, where the loader then draws it.
 * One file in public/brand/startup per portrait screen: [width, height, pixel ratio] in CSS pixels.
 */
const screens = [
  [375, 667, 2], [414, 896, 2], [375, 812, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3],
  [414, 896, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3], [420, 912, 3],
] as const;

export const startupImages = screens.map(([width, height, ratio]) => ({
  url: `/brand/startup/${width * ratio}x${height * ratio}.png`,
  media: `screen and (device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
}));
