export const languages = {
  ja: '日本語',
  en: 'English',
} as const;

export type Lang = keyof typeof languages;

export const ui = {
  ja: {
    'nav.about': '自己紹介',
    'nav.writing': '技術記事',
    'nav.projects': '制作物',
    'nav.experience': '経験',
    'nav.skills': 'スキル',
    'hero.scroll': 'スクロールして登る',
    'hero.github': 'GitHub',
    'hero.zenn': 'Zenn',
    'about.title': '自己紹介',
    'about.base': '拠点',
    'about.origin': '出身',
    'about.age': '年齢',
    'about.hobby': '趣味',
    'writing.title': '技術記事',
    'writing.subtitle': 'Zenn にて、仕組みを実際に動かして確かめる検証・設計記事を公開しています。',
    'writing.all': 'Zenn ですべて見る',
    'writing.read': '記事を読む',
    'pagination.prev': '前へ',
    'pagination.next': '次へ',
    'projects.title': '制作物',
    'projects.repo': 'リポジトリ',
    'projects.in_progress': '開発中',
    'projects.view_all': 'すべての制作物を見る',
    'projects.back_home': '制作物セクションへ戻る',
    'projects.empty': '該当する制作物がありません。',
    'experience.title': '経験',
    'experience.work_heading': 'スタートアップ 長期インターン（2024年3月 – 現在）',
    'experience.edu_heading': '学歴・バックグラウンド',
    'experience.count_suffix': '件のプロジェクト',
    'skills.title': 'スキル',
    'skills.lang_and_frameworks': '言語 & フレームワーク',
    'skills.data': 'データベース & データ基盤',
    'skills.infra': 'インフラ & ツール',
    'skills.other_languages': 'その他の言語',
    'footer.back_to_top': 'トップへ戻る',
    'footer.rights': 'All rights reserved.',
  },
  en: {
    'nav.about': 'About',
    'nav.writing': 'Writing',
    'nav.projects': 'Projects',
    'nav.experience': 'Experience',
    'nav.skills': 'Skills',
    'hero.scroll': 'Scroll to ascend',
    'hero.github': 'GitHub',
    'hero.zenn': 'Zenn',
    'about.title': 'About',
    'about.base': 'Base',
    'about.origin': 'Origin',
    'about.age': 'Age',
    'about.hobby': 'Outdoors',
    'writing.title': 'Writing',
    'writing.subtitle':
      'Technical articles on Zenn exploring security, authorization, and backend architecture through hands-on experiments.',
    'writing.all': 'All articles on Zenn',
    'writing.read': 'Read on Zenn',
    'pagination.prev': 'Prev',
    'pagination.next': 'Next',
    'projects.title': 'Projects',
    'projects.repo': 'Repository',
    'projects.in_progress': 'In Progress',
    'projects.view_all': 'View all projects',
    'projects.back_home': 'Back to Projects',
    'projects.empty': 'No matching projects.',
    'experience.title': 'Experience',
    'experience.work_heading': 'Startup Long-term Internship (Mar 2024 – Present)',
    'experience.edu_heading': 'Education & Background',
    'experience.count_suffix': ' projects',
    'skills.title': 'Skills',
    'skills.lang_and_frameworks': 'Languages & Frameworks',
    'skills.data': 'Databases & Data',
    'skills.infra': 'Infrastructure & Tools',
    'skills.other_languages': 'Other Languages',
    'footer.back_to_top': 'Back to base',
    'footer.rights': 'All rights reserved.',
  },
} as const;

export type UIKey = keyof (typeof ui)['ja'];

export function useTranslations(lang: Lang) {
  return function t(key: UIKey): string {
    return ui[lang][key];
  };
}
