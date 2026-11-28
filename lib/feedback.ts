/**
 * Where people send feedback about Quark. Same link as the API's BIRDBRAINS_FEEDBACK_URL
 * (sent in the thank-you email after a paid checkout). The mailto: default is a
 * placeholder until there is a real feedback form.
 */
export const FEEDBACK_URL =
  process.env.NEXT_PUBLIC_FEEDBACK_URL || 'mailto:feedback@quark.study?subject=Quark%20feedback';
