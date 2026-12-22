import type { Metadata } from "next";
import Link from "next/link";

import { B, Bullets, Contact, LEGAL, LegalPage, Loud, Section } from "@/components/legal";

export const metadata: Metadata = {
  title: "Terms of service — Christli",
  description: "The agreement between you and Christli for using the Christli apps and website.",
  alternates: { canonical: "/terms" },
};

const link = "font-medium text-ink hover:underline";

/**
 * The terms of service: the agreement for using Christli at all, for a
 * member and for a church. The licence for the phone app itself is the
 * EULA (`/eula`); how information is handled is the privacy policy.
 */
export default function TermsPage() {
  return (
    <LegalPage eyebrow="Terms" title="Terms of service" path="/terms">
      <p>
        These terms are an agreement between you and {LEGAL.operator}, {LEGAL.address}
        (&ldquo;we&rdquo;, &ldquo;us&rdquo;), for using the Christli apps and website (&ldquo;Christli&rdquo;).
        By creating an account, accepting an invitation, or using Christli, you agree to them, to our{" "}
        <Link href="/privacy" className={link}>privacy policy</Link>, and, for the phone apps, to the{" "}
        <Link href="/eula" className={link}>licence agreement</Link>. If you do not agree, do not use
        Christli.
      </p>

      <Section id="definitions" title="1. Words used here">
        <Bullets>
          <li>
            A <B>church</B> is an organisation that uses Christli for its people, with its branches and cells.
          </li>
          <li>
            An <B>administrator</B> is someone a church gives authority in Christli: an owner, pastor,
            administrator or leader.
          </li>
          <li>
            A <B>member</B> is anyone with an account in a church.
          </li>
          <li>
            <B>Content</B> is anything put into Christli: records, notes, messages, photos, sermons, events
            and notices.
          </li>
        </Bullets>
      </Section>

      <Section id="eligibility" title="2. Who may use Christli">
        <p>
          You must be at least {LEGAL.minimumAge}, or use Christli with the permission and involvement of a
          parent or guardian. If you register a church or act for one, you confirm you are authorised to
          do so and to bind it to these terms.
        </p>
      </Section>

      <Section id="accounts" title="3. Your account">
        <Bullets>
          <li>Give accurate information and keep it up to date.</li>
          <li>
            Keep your password secret. You are responsible for what happens under your account until you
            tell us it has been compromised.
          </li>
          <li>One account per person. Do not share it, sell it or let anyone else use it.</li>
          <li>
            Tell us at <Contact /> straight away if you think someone else has used your account.
          </li>
        </Bullets>
      </Section>

      <Section id="churches" title="4. Churches and administrators">
        <p>A church, and each administrator acting for it, agrees to:</p>
        <Bullets>
          <li>
            have the right to record what it puts into Christli about its people, including any notice or
            consent the law requires, and the permission of a parent or guardian for anyone under{" "}
            {LEGAL.minimumAge};
          </li>
          <li>
            use members&rsquo; information only for the church&rsquo;s own pastoral care and
            administration, and keep it confidential;
          </li>
          <li>
            give roles only to people it trusts with what those roles can see, and remove them when they
            no longer need it;
          </li>
          <li>answer requests from its members about the information it keeps about them.</li>
        </Bullets>
        <p>
          We review churches before they open, and may decline, suspend or close a church that breaks
          these terms or does not appear to be genuine.
        </p>
      </Section>

      <Section id="use" title="5. Acceptable use">
        <p>You must not use Christli to:</p>
        <Bullets>
          <li>break any law, or help anyone else to;</li>
          <li>harass, threaten, defame or harm anyone, or share content that is hateful or obscene;</li>
          <li>record or share anyone&rsquo;s information without the right to;</li>
          <li>send spam, or contact people for purposes unrelated to the church;</li>
          <li>impersonate anyone, or misrepresent your connection to a church;</li>
          <li>
            get into accounts, churches or data you are not authorised for, or test, probe or get around
            our security;
          </li>
          <li>
            upload malware, overload or disrupt the service, or scrape or harvest data from it by
            automated means;
          </li>
          <li>copy, resell or build a competing product from Christli.</li>
        </Bullets>
      </Section>

      <Section id="content" title="6. Content">
        <p>
          You, or your church, keep ownership of the content you put into Christli. You give us a
          non-exclusive, worldwide, royalty-free licence to store, copy, process and display it only to
          provide and secure Christli for you and your church, for as long as it is in Christli and the backup
          period after. You confirm you have the right to give that licence.
        </p>
        <p>
          You are responsible for your content. We do not review it before it appears, but we may remove
          content or restrict an account that breaks these terms or the law, or that we are told to remove
          by a lawful authority.
        </p>
        <p>
          If you send us ideas or feedback, we may use them without any obligation to you.
        </p>
      </Section>

      <Section id="relationship" title="6A. Between a church and its members">
        <p>
          Christli connects a church and its members; it is not a party to what passes between them. The church
          decides who joins, what roles people hold, what is recorded and who sees it. Disagreements between
          a member and a church, or between members, are for them to settle. We can help a member reach the
          church about their information, but we do not decide membership, discipline, pastoral matters or
          doctrine, and nothing in Christli is religious, medical, legal or financial advice.
        </p>
      </Section>

      <Section id="care" title="6B. Care requests and emergencies">
        <p>
          A prayer or call request is passed to church leaders; it is not an emergency service and may not be
          read straight away. If you or someone else is in danger, or you need urgent medical or mental
          health help, contact the emergency services or a crisis line where you are. Do not rely on Christli
          for anything urgent.
        </p>
      </Section>

      <Section id="giving" title="7. Giving">
        <p>
          Christli records gifts a church receives; it does not take, hold or move money. Any gift is between
          you and your church. We are not responsible for gifts, receipts, refunds or tax treatment.
        </p>
      </Section>

      <Section id="ours" title="8. What belongs to us">
        <p>
          Christli itself — its software, design, name and logo — belongs to us and our licensors. These terms
          give you a right to use it, not any ownership of it. The phone apps are licensed under the{" "}
          <Link href="/eula" className={link}>licence agreement</Link>.
        </p>
      </Section>

      <Section id="reports" title="8A. Reporting content and copyright">
        <p>
          To report content that breaks these terms, or an account that is misused, write to <Contact />{" "}
          with where to find it and why it is a problem. If you believe something in Christli infringes your
          copyright, send us your name and contact details, what is infringed, where it appears, a statement
          that you believe in good faith that its use is not authorised, and that your notice is accurate. We
          will act promptly, which may include removing it, and may tell the person who added it. We end
          the accounts of people who repeatedly infringe.
        </p>
      </Section>

      <Section id="security" title="8B. Security and your devices">
        <p>
          Keep your phone and browser up to date, use a screen lock, and sign out of shared devices. You are
          responsible for your own devices and connections, and for any charges your network makes. Do not
          use Christli on a device that has been modified to remove its security, such as a jailbroken or rooted
          phone. Tell us of any weakness you find at <Contact /> and give us reasonable time to fix it before
          you share it; we will not take action against good-faith research that respects other people&rsquo;s
          data.
        </p>
      </Section>

      <Section id="third-party" title="9. Other services">
        <p>
          Christli links to and embeds other services, such as YouTube for sermon videos, maps for
          directions, and WhatsApp and your phone for calls and messages. They have their own terms, and
          we are not responsible for them.
        </p>
      </Section>

      <Section id="service" title="10. The service">
        <p>
          Christli is offered free of charge at present. We may change, add or remove features, and we will
          give reasonable notice of changes that take away something you rely on. We aim to keep Christli
          available but do not promise it will be uninterrupted, and we may suspend it for maintenance,
          security or reasons outside our control. If we introduce charges, we will tell you first, and
          nothing will be charged without your agreement.
        </p>
      </Section>

      <Section id="beta" title="10A. Early features">
        <p>
          Some features may be labelled early, beta or preview. They may change, be unreliable or be removed,
          and our promises about the rest of Christli apply to them only as far as the law requires.
        </p>
      </Section>

      <Section id="stores" title="10B. Apple and Google">
        <p>
          If you use the app from the App Store or Google Play, these terms are between you and us, not Apple
          or Google, which are not responsible for the app, its support or any claim about it. Their rules for
          apps and, for Apple, the licence terms in our{" "}
          <Link href="/eula" className={link}>licence agreement</Link>, also apply, and they may enforce those
          against you.
        </p>
      </Section>

      <Section id="ending" title="11. Ending">
        <p>
          You can stop using Christli at any time, and delete your account from the app as the{" "}
          <Link href="/privacy#delete" className={link}>privacy policy</Link> describes. A church can ask us
          to close it.
        </p>
        <p>
          We may suspend or close an account or church that breaks these terms, puts others at risk, or
          where the law requires it, with notice where it is reasonable to give it. Sections 6 to 8 and 12
          to 16 survive the end of these terms.
        </p>
      </Section>

      <Section id="disclaimer" title="12. Disclaimer">
        <Loud>
          Christli is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the fullest extent the
          law allows, we give no warranties, express or implied, including of merchantability, fitness for
          a particular purpose, accuracy and non-infringement, and we do not warrant that Christli will be
          error-free, secure or uninterrupted, or that content in it is accurate. Christli is a tool for
          church administration; it is not a substitute for professional, medical, legal or emergency
          help. In an emergency, contact the emergency services.
        </Loud>
      </Section>

      <Section id="liability" title="13. Limitation of liability">
        <Loud>
          To the fullest extent the law allows, we will not be liable for any indirect, incidental,
          special, consequential or punitive loss, or for loss of data, profits, goodwill or reputation,
          arising from or related to Christli, however caused, even if we were told it was possible. Our
          total liability for all claims arising from or related to Christli or these terms is limited to
          the greater of the amount you paid us for Christli in the twelve months before the claim and GHS
          500.
        </Loud>
        <p>
          Nothing in these terms limits liability that cannot be limited by law, such as for death or
          personal injury caused by negligence, or for fraud, or takes away rights you have as a consumer
          that cannot be waived.
        </p>
      </Section>

      <Section id="indemnity" title="14. Indemnity">
        <p>
          You will compensate us for claims, losses and reasonable costs (including legal fees) that arise
          from your content, your breach of these terms, or your misuse of Christli. If you act for a church,
          the church does too, for what it puts into Christli and how its administrators use it.
        </p>
      </Section>

      <Section id="law" title="15. Law and disputes">
        <p>
          These terms are governed by {LEGAL.law}. Before starting a formal dispute, write to us at{" "}
          <Contact /> and give us 30 days to try to resolve it. Any dispute that is not resolved goes
          to {LEGAL.courts}, which have exclusive jurisdiction, unless the law where you live gives you
          the right to bring it there.
        </p>
      </Section>

      <Section id="general" title="16. General">
        <Bullets>
          <li>
            <B>Changes.</B> We may update these terms. We will post the new version here with its date, and
            tell you in the app or by email before a material change takes effect. Using Christli after that
            means you accept it.
          </li>
          <li>
            <B>Whole agreement.</B> These terms, the privacy policy and the licence agreement are the whole
            agreement between you and us about Christli.
          </li>
          <li>
            <B>Severability.</B> If any part is found unenforceable, the rest stays in force.
          </li>
          <li>
            <B>No waiver.</B> Not enforcing a part of these terms is not giving up the right to.
          </li>
          <li>
            <B>Assignment.</B> You may not transfer these terms. We may, to a successor running Christli.
          </li>
          <li>
            <B>Events outside our control.</B> We are not liable for failing to perform because of events
            beyond our reasonable control.
          </li>
          <li>
            <B>Notices.</B> We send notices to the email on your account; you send them to <Contact />.
          </li>
          <li>
            <B>Electronic communications.</B> You agree that we may give you notices and records
            electronically, and that they satisfy any legal requirement that they be in writing.
          </li>
          <li>
            <B>Export and sanctions.</B> You will not use Christli where doing so would breach export or
            sanctions law.
          </li>
          <li>
            <B>Language and headings.</B> If these terms are translated, the English version prevails.
            Headings are for convenience only and do not change the meaning.
          </li>
          <li>
            <B>No partnership.</B> Nothing here makes you our agent, partner or employee, or us yours.
          </li>
          <li>
            <B>Third parties.</B> Apart from Apple and Google as described above, nobody who is not a party to
            these terms has a right to enforce them.
          </li>
        </Bullets>
      </Section>
    </LegalPage>
  );
}
