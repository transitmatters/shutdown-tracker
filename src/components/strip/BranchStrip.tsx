import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BranchedLine, branchDiagram } from '../../utils/branchStrip';
import { ShutdownEvent, lineVar } from '../../utils/events';

const FALLBACK_WIDTH = 350;

/** The element's width in px, kept current as it resizes. */
const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth || FALLBACK_WIDTH);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
};

interface BranchStripProps {
  line: BranchedLine;
  event?: ShutdownEvent;
}

/**
 * A branched line's strip diagram: the trunk forks into its branches, and every piece an event
 * closes is dotted between rings, so a shutdown that reaches several branches shows on each.
 */
export const BranchStrip = ({ line, event }: BranchStripProps) => {
  const { ref, width } = useWidth();
  const diagram = useMemo(() => branchDiagram(line, event, width), [line, event, width]);
  const color = lineVar(line);

  return (
    <div ref={ref} className="relative w-full" style={{ height: diagram.height }}>
      {/* Out of flow, so the drawing never holds its column wider than the screen */}
      <svg width={width} height={diagram.height} className="absolute left-0 top-0 overflow-visible">
        <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
          {diagram.open.map((d) => (
            <path key={d} d={d} strokeWidth={8} />
          ))}
          <g opacity={0.6}>
            {diagram.closed.map(({ d, pitch }) => (
              <path key={d} d={d} strokeWidth={6.4} strokeDasharray={`0 ${pitch}`} />
            ))}
          </g>
        </g>
        {diagram.terminals.map(({ x, y }) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={4}
            fill="var(--paper)"
            stroke={color}
            strokeWidth={2}
          />
        ))}
        {diagram.rings.map(({ x, y }) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={6.5}
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth={3}
          />
        ))}
        {diagram.badges.map(({ x, y, letter }) => (
          // Official fill in both themes, like the line bullets, so the white letter keeps contrast
          <g key={`${x}-${letter}`}>
            <circle cx={x} cy={y} r={10} fill="#00843d" />
            <text
              x={x}
              y={y + 4}
              textAnchor="middle"
              fill="#ffffff"
              className="text-[11px] font-extrabold"
            >
              {letter}
            </text>
          </g>
        ))}
        {diagram.labels.map(({ text, x, y, strong }) => (
          <text
            key={text}
            x={x}
            y={y}
            textAnchor="middle"
            fill={strong ? 'var(--ink)' : 'var(--mute)'}
            // A paper halo keeps text readable where it has to pass near a branch
            stroke="var(--paper)"
            strokeWidth={4}
            strokeLinejoin="round"
            paintOrder="stroke"
            className={strong ? 'text-label font-bold' : 'text-caption'}
          >
            {text}
          </text>
        ))}
      </svg>
    </div>
  );
};
