import { CTA } from "@/components/sections/cta";
import { Media } from "@/components/sections/media";
import { Scripture } from "@/components/sections/scripture";
import { FAQ } from "@/components/landing/faq";
import { Members } from "@/components/landing/members";
import { RunOfService } from "@/components/landing/run-of-service";
import { QuietDots } from "@/components/landing/quiet-dots";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { Story } from "@/components/landing/story";
import { TrySunday } from "@/components/landing/try-sunday";
import { Week } from "@/components/landing/week";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

/**
 * The marketing page, told in the product's own dots.
 *
 * The story at the top is the argument: the congregation drawn one dot
 * per person, moved by the scroll through the church, its branches, its
 * cells, Sunday's room and one name (`components/landing/story.tsx`).
 * What follows is Sunday from both sides (a check-in to try, then the
 * screen at the front and the remote that drives it), the rest of the
 * week, the media room, the member's side, the questions leaders ask,
 * the verse and the ask.
 */
export default function Home() {
  return (
    <>
      <SmoothScroll />
      <QuietDots />
      <SiteNav />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Story />
        <TrySunday />
        <RunOfService />
        <Week />
        <Media />
        <Members />
        <FAQ />
        {/* The verse sits between the argument and the ask: the last
            thing read before being asked to decide. */}
        <Scripture />
        <CTA />
      </main>
      <SiteFooter />
    </>
  );
}
