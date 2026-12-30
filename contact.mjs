const iconPaths = {
  arrow: '<path d="M6 18 18 6M8 6h10v10"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  whatsapp: '<path d="M20.5 11.9a8.5 8.5 0 0 1-12.7 7.4L3.5 20.5l1.1-4.3a8.5 8.5 0 1 1 15.9-4.3Z"/><path d="m9 8-1 .4c-.7 2.6 3.3 6.6 5.9 6l.5-1.1-2-1.3-.8.8a6.5 6.5 0 0 1-2.4-2.4l.8-.8L9 8Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>'
};

const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${iconPaths[name]}</svg>`;
const requiredMark = '<span class="enquiry-required" aria-hidden="true">*</span>';

export function renderContact(route, config, routes, escapeHtml) {
  const { businessEmail, businessPhone, businessPhoneDisplay } = config.connect;
  const email = escapeHtml(businessEmail);
  const enquirySubject = escapeHtml(`${config.companyName} project enquiry`);
  const meetingUrl = `mailto:${email}?subject=${encodeURIComponent(`${config.companyName} consultation request`)}`;
  const whatsappUrl = `https://wa.me/${businessPhone.replace(/\D/g, '')}`;
  const options = values => values.map(value => `<option>${escapeHtml(value)}</option>`).join('');
  const services = routes.find(page => page.kind === 'services').sections.map(([title]) => title);
  const countries = ['Australia', 'Canada', 'France', 'Germany', 'India', 'Japan', 'Netherlands', 'New Zealand', 'Saudi Arabia', 'Singapore', 'United Arab Emirates', 'United Kingdom', 'United States'];
  const dialCodes = ['+1', '+33', '+44', '+49', '+61', '+65', '+81', '+91', '+966', '+971'];
  return `<main id="main-content" class="contact-page">
  <div class="contact-layout">
    <section class="contact-side" aria-labelledby="contact-title">
      <p class="eyebrow"><i aria-hidden="true"></i>${escapeHtml(route.eyebrow)}</p>
      <h1 id="contact-title">${escapeHtml(route.heading)} <em>${escapeHtml(route.headingAccent)}</em></h1>
      <p class="contact-lede">${escapeHtml(route.body)}</p>
      <div class="contact-actions">
        <a class="contact-button" href="#project-enquiry">Start a project ${icon('arrow')}</a>
        <a class="contact-button contact-button-outline" href="${meetingUrl}">${icon('calendar')} Request a consultation</a>
      </div>
      <ul class="contact-methods" role="list">
        <li><a href="mailto:${email}"><span class="contact-method-icon">${icon('email')}</span><strong>Email us</strong><span>${email}</span></a></li>
        <li><a href="${whatsappUrl}"><span class="contact-method-icon contact-method-whatsapp">${icon('whatsapp')}</span><strong>Chat on WhatsApp</strong><span>${escapeHtml(businessPhoneDisplay)}</span></a></li>
        <li><a href="${meetingUrl}"><span class="contact-method-icon">${icon('calendar')}</span><strong>Schedule a meeting</strong><span>Request a discovery call</span></a></li>
      </ul>
      <div class="contact-location">
        <div class="contact-map" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <p>${icon('pin')} <strong>India</strong> <span aria-hidden="true">·</span> Working with clients worldwide</p>
        <ul class="contact-location-details" role="list">
          <li>Global delivery</li><li>Flexible engagement</li><li>Long-term support</li>
        </ul>
      </div>
    </section>
    <section class="enquiry-panel" id="project-enquiry" aria-labelledby="enquiry-title" tabindex="-1">
      <header>
        <h2 id="enquiry-title">Project Enquiry</h2>
        <p>Tell us about your project. We’ll prepare an email draft for you to review and send.</p>
      </header>
      <form class="enquiry-form" data-enquiry-email="${email}" data-enquiry-subject="${enquirySubject}" action="mailto:${email}" method="post" enctype="text/plain">
        <label>Full name ${requiredMark}<input name="name" autocomplete="name" placeholder="Your name" required></label>
        <label>Business email ${requiredMark}<input name="email" type="email" autocomplete="email" placeholder="you@company.com" required></label>
        <label>Company name<input name="company" autocomplete="organization" placeholder="Your company (optional)"></label>
        <label>Country ${requiredMark}<input name="country" list="enquiry-countries" autocomplete="country-name" placeholder="Select or enter country" required></label>
        <datalist id="enquiry-countries">${options(countries)}</datalist>
        <fieldset class="enquiry-phone">
          <legend>Phone / WhatsApp</legend>
          <div class="enquiry-phone-fields">
            <input name="dialCode" type="tel" autocomplete="tel-country-code" aria-label="International dialing code" list="enquiry-dial-codes" value="+91">
            <datalist id="enquiry-dial-codes">${options(dialCodes)}</datalist>
            <input name="phone" type="tel" autocomplete="tel-national" aria-label="Phone or WhatsApp number" placeholder="Enter number">
          </div>
        </fieldset>
        <label>Service required ${requiredMark}
          <select name="service" required><option value="">Choose a service</option>${options(services)}<option>Other / still deciding</option></select>
        </label>
        <label>Type of engagement ${requiredMark}
          <select name="engagement" required><option value="">Select engagement type</option><option>Focused sprint</option><option>Product build</option><option>Connected systems</option><option>Ongoing engineering</option><option>Still deciding</option></select>
        </label>
        <label>Estimated budget
          <input name="budget" list="enquiry-budgets" placeholder="Select or enter budget (optional)">
        </label>
        <datalist id="enquiry-budgets"><option>Budget under discussion</option><option>Under INR 2 lakh</option><option>INR 2–5 lakh</option><option>INR 5–10 lakh</option><option>INR 10 lakh or more</option></datalist>
        <label>Expected timeline
          <select name="timeline"><option value="">Select timeline (optional)</option><option>As soon as possible</option><option>Within 1–3 months</option><option>Within 3–6 months</option><option>Flexible</option></select>
        </label>
        <label>Website<input type="url" name="website" autocomplete="url" placeholder="https://yourcompany.com (optional)"></label>
        <label class="enquiry-wide">Project description ${requiredMark}
          <textarea name="description" rows="3" placeholder="Describe your project, goals and any key requirements…" required></textarea>
        </label>
        <div class="enquiry-consent enquiry-wide">
          <input id="enquiry-consent" type="checkbox" name="consent" required>
          <label for="enquiry-consent">I agree to the <a href="/privacy-policy/">Privacy Policy</a> and allow ${escapeHtml(config.companyName)} to contact me regarding this enquiry.</label>
        </div>
        <button class="contact-button enquiry-wide" type="submit" disabled>Open project enquiry email ${icon('arrow')}</button>
        <noscript><p class="enquiry-wide">Email us directly at <a href="mailto:${email}">${email}</a>.</p></noscript>
        <p class="enquiry-status enquiry-wide" data-form-status role="status"></p>
      </form>
    </section>
  </div>
</main>`;
}
