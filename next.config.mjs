/** @type {import('next').NextConfig} */
const config = {
  async redirects() {
    // Les moteurs et les anciens favoris peuvent encore demander le logo sous son ancien nom.
    return [{ source: '/logo-noir.png', destination: '/logo-noir.jpg', permanent: true }]
  },
}

export default config
