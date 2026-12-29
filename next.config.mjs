export default {
  poweredByHeader: false,
  devIndicators: false,
  logging: { serverFunctions: false, browserToTerminal: false },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        {key:'X-Content-Type-Options',value:'nosniff'},
        {key:'Referrer-Policy',value:'no-referrer'},
        {key:'Content-Security-Policy',value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"},
        {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}
      ]
    }]
  }
}
