/* Public identifiers only. Keep secrets in the hosting environment. */
window.GPC_CONFIG = Object.freeze({
  formsEnabled: false, // Enable only after verifying reception end to end.
  leadEndpoint: '/api/leads',
  newsletterEnabled: false,
  newsletterEndpoint: '', // Connect a subscription provider that records consent and supports unsubscribe.
  trackingEnabled: false,
  ga4Id: 'G-1B64R6Q5KH',
  gtmId: 'GTM-NZRB3RN2', // Production container. GA4/Meta are configured inside GTM to avoid duplicate tags.
  metaPixelId: '',
  phones: { general: '543417560704', padel: '543417560704', eventos: '5493417828537', bar: '5493417828537', viandas: '5493417828537' }
});
