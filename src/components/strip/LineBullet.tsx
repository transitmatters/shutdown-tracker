import classNames from 'classnames';
import { Lines } from '../../store';
import { LINE_CODES, LineKey, lineKey } from '../../utils/events';

// Official MBTA fills in both themes: a bullet is a filled sign, not a stroke on the ground,
// so it keeps the contrast its code needs. Orange takes ink, the rest take white.
const BULLET: Record<LineKey, { fill: string; ink: string }> = {
  red: { fill: '#da291c', ink: '#ffffff' },
  orange: { fill: '#ed8b00', ink: '#141414' },
  blue: { fill: '#003da5', ink: '#ffffff' },
  green: { fill: '#00843d', ink: '#ffffff' },
  cr: { fill: '#80276c', ink: '#ffffff' },
};

interface LineBulletProps {
  line: Lines | 'commuter-rail';
  size?: 'sm' | 'md' | 'lg';
}

/** Filled circle with the line's two-letter code. Decorative: always sits beside the line name. */
export const LineBullet = ({ line, size = 'md' }: LineBulletProps) => (
  <span
    aria-hidden
    style={{ backgroundColor: BULLET[lineKey(line)].fill, color: BULLET[lineKey(line)].ink }}
    className={classNames('inline-grid shrink-0 place-items-center rounded-full font-extrabold', {
      'h-6 w-6 text-[10.5px] tracking-[0.02em]': size === 'sm',
      'h-[30px] w-[30px] text-[11px]': size === 'md',
      'h-9 w-9 text-[13px]': size === 'lg',
    })}
  >
    {LINE_CODES[lineKey(line)]}
  </span>
);
