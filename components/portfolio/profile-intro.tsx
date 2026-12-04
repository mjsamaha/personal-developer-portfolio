import { MapPin } from "lucide-react";
import { BorderBeam } from "@/components/portfolio/effects/border-beam";
import { ChartGrid } from "@/components/portfolio/effects/chart-grid";
import { FlightMotif } from "@/components/portfolio/effects/flight-motif";
import { SplitHeadline } from "@/components/portfolio/effects/split-headline";
import { ExternalLink } from "@/components/portfolio/external-link";
import { MarkdownContent } from "@/components/portfolio/markdown-content";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { ContactLink } from "@/lib/portfolio/contact";
import { buildHeroContent } from "@/lib/portfolio/hero-content";
import type { HeroActions } from "@/lib/portfolio/nav";

type ProfileIntroProps = {
  profile: {
    displayName: string;
    headline: string;
    bio: string;
    location?: string;
  } | null;
  // Published skills, in query order; the hero highlights the first few distinct names.
  skills?: ReadonlyArray<{ name: string }>;
  // Only actions whose destination section renders are present.
  actions?: HeroActions;
  // Secure external links promoted next to the actions.
  links?: ContactLink[];
};

const CENTER = 240;
const TICK_RING_RADIUS = 212;

// Compass-style ring: a long tick every 30 degrees and a short one every 5.
const TICK_RING = Array.from({ length: 72 }, (_, index) => {
  const angle = (index * 5 * Math.PI) / 180;
  const inner = TICK_RING_RADIUS - (index % 6 === 0 ? 16 : 7);
  const at = (radius: number) =>
    `${(CENTER + radius * Math.sin(angle)).toFixed(1)} ${(CENTER - radius * Math.cos(angle)).toFixed(1)}`;
  return `M${at(TICK_RING_RADIUS)}L${at(inner)}`;
}).join("");

const FLIGHT_ARC = [
  [52, 372],
  [188, 386],
  [252, 168],
  [410, 98],
] as const;

function pointOnArc(t: number) {
  const u = 1 - t;
  const [p0, p1, p2, p3] = FLIGHT_ARC;
  const at = (axis: 0 | 1) =>
    u ** 3 * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t ** 3 * p3[axis];
  return { x: at(0), y: at(1) };
}

const ARC_PATH = `M${FLIGHT_ARC[0].join(" ")}C${FLIGHT_ARC[1].join(" ")} ${FLIGHT_ARC[2].join(" ")} ${FLIGHT_ARC[3].join(" ")}`;
const ARC_NODES = [0.2, 0.48, 0.74].map(pointOnArc);
const SIGNAL_NODES = [
  { x: 346, y: 336 },
  { x: 402, y: 292 },
  { x: 430, y: 368 },
];

// Decorative only: nautical chart rings and bearing, a flight path ending in a gull, and a few
// connected signal points. It stays out of the accessibility tree and is dropped below lg so it
// never sits behind text.
function HeroArt() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 mx-auto hidden w-full max-w-5xl lg:block"
    >
      <svg
        viewBox="0 0 480 480"
        fill="none"
        focusable="false"
        className="absolute top-1/2 right-0 size-[30rem] -translate-y-1/2 translate-x-[12%]"
      >
        <g strokeWidth="1">
          <circle cx={CENTER} cy={CENTER} r="70" className="stroke-input/25" />
          <circle cx={CENTER} cy={CENTER} r="130" className="stroke-input/25" />
          <circle cx={CENTER} cy={CENTER} r="190" className="stroke-input/25" />
          <path d={TICK_RING} className="stroke-input/45" />
          <path d="M240 28V452M28 240H452" strokeDasharray="2 6" className="stroke-input/25" />
          <path d="M240 240L410 98" strokeDasharray="3 5" className="stroke-highlight/40" />
        </g>

        <path d={ARC_PATH} strokeWidth="1.5" strokeLinecap="round" className="stroke-primary/60" />
        {ARC_NODES.map((node) => (
          <circle key={node.x} cx={node.x} cy={node.y} r="3" className="fill-primary" />
        ))}
        <circle
          cx={ARC_NODES[1].x}
          cy={ARC_NODES[1].y}
          r="8"
          strokeWidth="1"
          className="stroke-primary/35"
        />
        <path
          id="hero-gull-fallback"
          d="M0 0Q8-11 20-8M0 0Q-8-11-20-8"
          transform="translate(410 98) rotate(-8)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-highlight"
        />

        <g strokeWidth="1">
          <path
            d={`M${SIGNAL_NODES[0].x} ${SIGNAL_NODES[0].y}L${SIGNAL_NODES[1].x} ${SIGNAL_NODES[1].y}L${SIGNAL_NODES[2].x} ${SIGNAL_NODES[2].y}Z`}
            className="stroke-input/45"
          />
          <circle
            cx={SIGNAL_NODES[0].x}
            cy={SIGNAL_NODES[0].y}
            r="11"
            className="stroke-highlight/35"
          />
          <circle
            cx={SIGNAL_NODES[0].x}
            cy={SIGNAL_NODES[0].y}
            r="20"
            className="stroke-highlight/15"
          />
        </g>
        {SIGNAL_NODES.map((node) => (
          <circle key={node.x} cx={node.x} cy={node.y} r="3.5" className="fill-highlight/80" />
        ))}
      </svg>
    </div>
  );
}

export function ProfileIntro({
  profile,
  skills = [],
  actions = {},
  links = [],
}: ProfileIntroProps) {
  if (profile === null) {
    return null;
  }

  const { excerpt, interests, showFullBio } = buildHeroContent({ bio: profile.bio, skills });
  const hasActions = Boolean(actions.primary || actions.secondary || links.length > 0);

  return (
    <>
      <section aria-labelledby="profile-heading" className="relative isolate overflow-hidden">
        <ChartGrid />
        <HeroArt />
        <FlightMotif />

        <div className="relative mx-auto w-full max-w-5xl px-6 py-14 md:py-20 lg:py-28">
          <div className="flex max-w-2xl min-w-0 flex-col items-start gap-6 lg:max-w-xl">
            {profile.location ? (
              <Badge
                variant="outline"
                size="lg"
                className="h-auto min-h-7 max-w-full py-1 whitespace-normal [overflow-wrap:anywhere]"
              >
                <MapPin data-icon="inline-start" aria-hidden="true" />
                {profile.location}
              </Badge>
            ) : null}

            <div className="flex flex-col gap-5">
              <h1
                id="profile-heading"
                className="text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.01em] text-balance [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl"
              >
                {profile.displayName}
              </h1>
              <span
                aria-hidden="true"
                className="hero-rule block h-0.5 w-14 rounded-full bg-highlight"
              />
              <p
                id="profile-headline"
                className="text-xl leading-[1.35] text-pretty [overflow-wrap:anywhere] md:text-2xl"
              >
                {profile.headline}
              </p>
              <SplitHeadline targetId="profile-headline" />
            </div>

            {excerpt ? (
              <p className="max-w-[60ch] text-base leading-[1.65] text-pretty text-muted-foreground [overflow-wrap:anywhere]">
                {excerpt}
              </p>
            ) : null}

            {interests.length > 0 ? (
              <div
                data-hero-accent
                className="relative flex max-w-full flex-col gap-2 rounded-lg border border-border p-3"
              >
                <p
                  id="hero-interests-label"
                  className="text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase"
                >
                  Technical interests
                </p>
                <ul aria-labelledby="hero-interests-label" className="flex flex-wrap gap-2">
                  {interests.map((name) => (
                    <li key={name} className="max-w-full">
                      <Badge
                        variant="outline"
                        size="lg"
                        className="h-auto min-h-7 max-w-full font-mono whitespace-normal [overflow-wrap:anywhere]"
                      >
                        {name}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <BorderBeam />
              </div>
            ) : null}

            {hasActions ? (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {actions.primary ? (
                  <a href={actions.primary.href} className={buttonVariants({ size: "lg" })}>
                    {actions.primary.label}
                  </a>
                ) : null}
                {actions.secondary ? (
                  <a
                    href={actions.secondary.href}
                    className={buttonVariants({ variant: "outline", size: "lg" })}
                  >
                    {actions.secondary.label}
                  </a>
                ) : null}
                {links.map((link) => (
                  <ExternalLink
                    key={`${link.kind}-${link.url}`}
                    href={link.url}
                    variant="ghost"
                    size="lg"
                  >
                    {link.label}
                  </ExternalLink>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {showFullBio ? (
        <div className="mx-auto w-full max-w-5xl px-6 pb-14 md:pb-20">
          <div className="flex flex-col gap-4 border-t border-border pt-10">
            <p className="text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">
              Biography
            </p>
            <MarkdownContent content={profile.bio} variant="reading" demoteHeadings />
          </div>
        </div>
      ) : null}
    </>
  );
}
