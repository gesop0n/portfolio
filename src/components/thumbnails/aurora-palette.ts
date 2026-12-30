/**
 * オーロラサムネイルの配色。
 *
 * 色は CSS カスタムプロパティとして流し込まれる。ライトは `--aurora-light-*`、
 * ダークは `--aurora-dark-*` という別々の入力として出力し、実際に SVG が参照する
 * `--aurora-*` へどちらを写すかは AuroraThumbnail.astro 側のルールが決める。
 * (インライン style は常にスタイルシートより強いので、テーマ切り替えを効かせるには
 *  インライン側を入力専用にしておく必要がある)
 */

export interface AuroraColors {
  /** 左上の帯 */
  blue: string;
  sky: string;
  ice: string;
  cloud: string;
  /** 中央を横切る帯 */
  cyan: string;
  mist: string;
  teal: string;
  /** 左下の帯 */
  pink: string;
  lilac: string;
  lavender: string;
  /** 右下の帯 */
  violet: string;
  /** 帯の上に重なる光のリボン */
  highlight: string;
  /** SVG の背面に敷くベースグラデーション */
  baseStart: string;
  baseMid: string;
  baseEnd: string;
}

export interface AuroraPalette {
  light: AuroraColors;
  dark: AuroraColors;
}

/**
 * 既定パレット（シアン〜青〜紫〜ピンクの類似色配色）。
 * spaco 本体の Aurora preset は全面背景向けで淡いため、小さなサムネイルでも
 * 色が見えるよう色相はそのままに明度を中央へ寄せ、彩度を上げてある。
 */
export const AURORA_PALETTE: AuroraPalette = {
  light: {
    blue: '#5470f6',
    sky: '#5f96f7',
    ice: '#76bef7',
    cloud: '#93d6e7',
    cyan: '#64d5f0',
    mist: '#7fd1f0',
    teal: '#6fd4ec',
    pink: '#dd88e1',
    lilac: '#c073ef',
    lavender: '#846cf7',
    violet: '#8961f7',
    highlight: '#ffffff',
    baseStart: '#7fa7f8',
    baseMid: '#a5d7d7',
    baseEnd: '#7f9df8',
  },
  dark: {
    blue: '#2942a2',
    sky: '#224d98',
    ice: '#1b396d',
    cloud: '#173050',
    cyan: '#1d6a8b',
    mist: '#1d4b6a',
    teal: '#1e6b8d',
    pink: '#5d3576',
    lilac: '#56358d',
    lavender: '#423689',
    violet: '#5238a9',
    highlight: '#a3b2e8',
    baseStart: '#14214a',
    baseMid: '#153243',
    baseEnd: '#221d4b',
  },
};

/**
 * 制作物ごとのオーロラ配色プリセット。
 * それぞれ類似色配色をベースに、ライトはブライト〜ライトトーン、
 * ダークはディープ〜ダークトーンで揃えている。
 */
export const AURORA_PRESETS = {
  /** ローズ〜ピーチ〜アプリコット〜ソフトラベンダーの暖色系オーロラ */
  warm: {
    light: {
      blue: '#f0719b',
      sky: '#f68db3',
      ice: '#fba9b8',
      cloud: '#fdd2b9',
      cyan: '#fbb07c',
      mist: '#fdc79b',
      teal: '#f89b84',
      pink: '#d78ce8',
      lilac: '#b993f2',
      lavender: '#9eb4f7',
      violet: '#c67be3',
      highlight: '#fff8f2',
      baseStart: '#f59ab9',
      baseMid: '#fcd5b5',
      baseEnd: '#c7a4f2',
    },
    dark: {
      blue: '#8a3456',
      sky: '#964262',
      ice: '#7d3f52',
      cloud: '#5e3942',
      cyan: '#9c563a',
      mist: '#7c4b3c',
      teal: '#8f473e',
      pink: '#6e3a7a',
      lilac: '#593d80',
      lavender: '#3f4578',
      violet: '#62367c',
      highlight: '#f5c7b8',
      baseStart: '#3d1c2e',
      baseMid: '#3b2422',
      baseEnd: '#2a1d40',
    },
  },
  /** ゴールド〜アンバー〜カッパーの暖色金属系オーロラ */
  amber: {
    light: {
      blue: '#d97706',
      sky: '#e8931a',
      ice: '#f5b841',
      cloud: '#fde08d',
      cyan: '#eab308',
      mist: '#f7d154',
      teal: '#e08e24',
      pink: '#d96b27',
      lilac: '#c2571a',
      lavender: '#a65e38',
      violet: '#b45309',
      highlight: '#fffbeb',
      baseStart: '#e8a238',
      baseMid: '#f6d882',
      baseEnd: '#cc7a3d',
    },
    dark: {
      blue: '#7c3f0c',
      sky: '#944f12',
      ice: '#6e3d14',
      cloud: '#4f2f14',
      cyan: '#8a6210',
      mist: '#6b4c14',
      teal: '#804c14',
      pink: '#7a3318',
      lilac: '#632b19',
      lavender: '#4a291b',
      violet: '#6b2f10',
      highlight: '#f7d488',
      baseStart: '#2e1808',
      baseMid: '#33220c',
      baseEnd: '#29140b',
    },
  },
} satisfies Record<string, AuroraPalette>;

/**
 * 既定パレットからの差分。指定したキーだけ上書きされる。
 *
 * ```ts
 * thumbnail: {
 *   kind: 'aurora',
 *   palette: {
 *     light: { violet: '#7c3aed', pink: '#f472b6' },
 *     dark: { violet: '#4c1d95' },
 *   },
 * }
 * ```
 */
export interface AuroraPaletteOverride {
  light?: Partial<AuroraColors>;
  dark?: Partial<AuroraColors>;
}

/** baseStart → --aurora-base-start のように camelCase を CSS 変数名へ */
function toCssVar(key: string, prefix: string): string {
  return `--${prefix}-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
}

/** インライン style に渡す CSS 変数の宣言列を組み立てる */
export function auroraStyle(override: AuroraPaletteOverride = {}): string {
  const light = { ...AURORA_PALETTE.light, ...override.light };
  const dark = { ...AURORA_PALETTE.dark, ...override.dark };

  return [
    ...Object.entries(light).map(([key, color]) => `${toCssVar(key, 'aurora-light')}: ${color}`),
    ...Object.entries(dark).map(([key, color]) => `${toCssVar(key, 'aurora-dark')}: ${color}`),
  ].join('; ');
}
