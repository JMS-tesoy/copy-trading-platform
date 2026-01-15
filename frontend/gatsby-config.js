/**
 * Gatsby Configuration
 */

require("dotenv").config({
  path: `.env.${process.env.NODE_ENV}`,
});

module.exports = {
  siteMetadata: {
    title: 'Copy Trading Platform',
    description: 'Professional MT4/MT5 copy trading platform',
    author: '@copytrading',
    siteUrl: 'https://copytrading.app',
  },
  plugins: [
    'gatsby-plugin-image',
    'gatsby-plugin-sharp',
    'gatsby-transformer-sharp',
    'gatsby-plugin-sass', // <--- ADD THIS LINE
    {
      resolve: 'gatsby-plugin-manifest',
      options: {
        name: 'Copy Trading Platform',
        short_name: 'CopyTrade',
        start_url: '/',
        background_color: '#0A0D14',
        theme_color: '#7B68EE',
        display: 'standalone',
        icon: 'src/images/icon.svg',
      },
    },
  ],
};