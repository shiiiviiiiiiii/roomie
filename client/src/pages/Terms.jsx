import LegalPage from '../components/LegalPage';

export default function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p className="muted">Last updated: <strong>[TODO: insert date]</strong></p>

      <h2>1. About Roomie</h2>
      <p>
        Roomie (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is an online marketplace that helps people across
        India find rooms, flatmates and rental listings. Roomie is a platform for
        discovery and communication only — we are not a party to any rental, lease,
        licence or flatmate agreement arranged between users, and we do not act as a
        broker, agent or property manager.
      </p>
      <p>
        These terms are operated by <strong>[TODO: legal entity name]</strong>,
        <strong> [TODO: registered address]</strong>. By creating an account or using
        Roomie you agree to these terms.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>You must be at least 18 years old to use Roomie.</li>
        <li>Provide accurate profile information and keep your password confidential.</li>
        <li>You are responsible for all activity under your account. Tell us promptly at <strong>[TODO: support email]</strong> if you suspect unauthorised access.</li>
        <li>One account per person; we may suspend accounts created to evade moderation.</li>
      </ul>

      <h2>3. Posting listings</h2>
      <ul>
        <li>Only list properties you are entitled to advertise (as owner, tenant seeking a flatmate, or authorised representative).</li>
        <li>Listings must be accurate: rent, deposit, furnishing, availability and location must reflect reality. Do not post misleading photos.</li>
        <li>Do not post listings to harvest personal data, or include other people&apos;s phone numbers or addresses without consent.</li>
        <li>We may hide, edit or remove listings that breach these terms or attract credible reports.</li>
      </ul>

      <h2>4. Renting and flatmate arrangements</h2>
      <p>
        Any tenancy, rent-sharing or flatmate arrangement you enter into is strictly
        between you and the other party. Roomie does not verify identities, property
        ownership, or the safety or legality of any property. Always verify details
        independently, meet in safe public circumstances where possible, and never
        transfer money before you are satisfied. See our safety guidance on listing pages.
      </p>

      <h2>5. Acceptable use</h2>
      <p>You must not:</p>
      <ul>
        <li>Harass, threaten or discriminate against other users, or send unsolicited commercial messages.</li>
        <li>Post unlawful, obscene, defamatory or infringing content.</li>
        <li>Scrape the service, probe other users&apos; accounts, or attempt to disrupt the platform.</li>
        <li>Use Roomie for any purpose other than finding or offering rooms and flatmates.</li>
      </ul>

      <h2>6. Your content</h2>
      <p>
        You retain ownership of the photos, descriptions and messages you post. By
        posting, you grant us a non-exclusive licence to display that content on
        Roomie as needed to operate the service. You warrant that you have the
        rights to everything you upload.
      </p>

      <h2>7. Reports and moderation</h2>
      <p>
        Users can report listings or behaviour that breaches these terms. We review
        reports and may warn, suspend or permanently remove accounts. Serious or
        illegal behaviour may be referred to law enforcement.
      </p>

      <h2>8. Liability</h2>
      <p>
        Roomie is provided &ldquo;as is&rdquo;. To the maximum extent permitted by law, we
        exclude liability for loss arising from your use of the platform, your
        dealings with other users, or the accuracy of listings. Nothing in these
        terms limits liability that cannot be limited under Indian law.
      </p>

      <h2>9. Termination</h2>
      <p>
        You may delete your account at any time from your profile settings. We may
        suspend or terminate accounts that breach these terms. Provisions that by
        their nature should survive (including liability and content licences) do so.
      </p>

      <h2>10. Changes to these terms</h2>
      <p>
        We may update these terms from time to time. Material changes will be
        highlighted in the app; continued use after the effective date constitutes
        acceptance.
      </p>

      <h2>11. Governing law</h2>
      <p>
        These terms are governed by the laws of India. Disputes are subject to the
        exclusive jurisdiction of the courts at <strong>[TODO: city]</strong>.
      </p>

      <h2>12. Contact</h2>
      <p>
        Questions about these terms: <strong>[TODO: support email]</strong>,
        <strong> [TODO: phone (optional)]</strong>.
      </p>
    </LegalPage>
  );
}
