import posthog from 'posthog-js'

// Runs once in the browser before the app starts (Next.js 15.3+).
// If the token is missing the app still works; events are only printed to the console.
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN

if (token) {
  posthog.init(token, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
    defaults: '2026-01-30',
    // Profiles are only created for people we identify (login), not for anonymous visitors.
    person_profiles: 'identified_only',
    loaded: (ph) => {
      ph.register({ app_name: 'medfab-backoffice', app_version: 'v1' })
    },
  })
}
