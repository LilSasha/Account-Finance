const LOGO_LIGHT = '/assets/aistudio/LogoBlack_db22cc4c.png';
const LOGO_DARK = '/assets/aistudio/LogoWhite_4642845b.png';

export function BrandMark({
  inverted = false,
  size = 'md',
}: {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const heightClass =
    size === 'sm'
      ? 'h-8 sm:h-9'
      : size === 'lg'
        ? 'h-11 sm:h-12'
        : 'h-9 sm:h-10';

  if (inverted) {
    return (
      <span className="inline-flex items-center select-none shrink-0">
        <img
          src={LOGO_DARK}
          alt="McAccount — Gestão Financeira Pessoal"
          referrerPolicy="no-referrer"
          className={`${heightClass} w-auto max-w-[200px] object-contain object-left`}
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center select-none shrink-0">
      <img
        src={LOGO_LIGHT}
        alt="McAccount — Gestão Financeira Pessoal"
        referrerPolicy="no-referrer"
        className={`${heightClass} w-auto max-w-[190px] object-contain object-left dark:hidden`}
      />
      <img
        src={LOGO_DARK}
        alt="McAccount — Gestão Financeira Pessoal"
        referrerPolicy="no-referrer"
        className={`${heightClass} w-auto max-w-[190px] object-contain object-left hidden dark:block`}
      />
    </span>
  );
}
