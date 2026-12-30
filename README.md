# AGENTRIXS corporate website

This workspace contains a dependency-free static site generator. Pages are emitted as HTML files so each route has meaningful content and metadata in its initial response; page content does not depend on client-side route replacement.

Edit `home.mjs` for the homepage and partner list, `build.mjs` for shared layouts, `contact.mjs` for the enquiry page, and `routes.json` for route copy and policies. Update business contact details and AI Caller availability in `site.config.json`. Browser interactions live in `main.js`. VS Code Live Server is configured to serve `dist/`.

## Build

Requires Node.js 18 or later.

```sh
npm run build
```

The build generates `dist/` and runs automated SEO checks. Set `SITE_URL` to the approved public origin to include absolute canonical URLs, Open Graph URLs, and `sitemap.xml`. A Vercel production build falls back to Vercel's production domain when the system environment variables are exposed:

```sh
SITE_URL=https://approved-domain.example npm run build
```

Vercel serves `dist/` and normalizes page URLs to a trailing slash. For another static host, serve each directory's `index.html` at its trailing-slash URL, redirect alternate forms to that URL, and return HTTP 404 for unknown pages.

## Launch and discovery

- Verify the production property in [Google Search Console](https://support.google.com/webmasters/answer/9008080) and [Bing Webmaster Tools](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b), then submit the production sitemap. Set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` to the respective tag values when using HTML verification.
- Set `GA4_MEASUREMENT_ID` after approving the measurement property and configuring the applicable consent settings. Verify page views and referrals, and disable enhanced automatic form interaction measurement for this site. The custom `enquiry_draft_open` event carries no form values and measures intent. Confirmed enquiries can be counted in the inbox.
- Run `npm run check:seo -- https://your-production-domain.example` after launch to check public URLs, metadata, asset responses, the sitemap, 404 handling and the contact redirect. The live check sends crawler user-agent headers. Also verify real crawler access in the search consoles and your hosting security logs.
- Use the search consoles to monitor indexed pages, impressions and clicks. Review organic and identifiable AI referrals in analytics. Review IndexNow when publishing or changing pages frequently enough to benefit from change notifications.
- Keep public profiles and product documentation aligned with `site.config.json`. Review AI Caller availability by its configured review date and update the approved status in one place. The build uses it for the product pages, homepage and supplemental `llms.txt`.
- The enquiry form and consultation link prepare email drafts. A server-side inbox or scheduling integration would require an approved provider.

`robots.txt` allows public crawling, including Googlebot and Bingbot. It explicitly allows OAI-SearchBot and ChatGPT-User and retains the existing GPTBot training opt-out pending a company decision. See [OpenAI's crawler guidance](https://developers.openai.com/api/docs/bots).
