import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    //   Ignore ESLint errors during production builds
    eslint: {
        ignoreDuringBuilds: true,
    },

    //   Ignore TypeScript type errors during production builds
    typescript: {
        ignoreBuildErrors: true,
    },

    webpack(config) {
        config.module.rules.push({
            test: /\.svg$/,
            issuer: /\.[jt]sx?$/,
            use: ["@svgr/webpack"],
        });
        return config;
    },

    // Personal pages stay out of search results
    async headers() {
        const personal = ["auth", "cart", "checkout", "login", "register", "profile", "order", "order-success"];
        return [
            {
                source: `/:lang/(${personal.join("|")})/:path*`,
                headers: [{ key: "X-Robots-Tag", value: "noindex" }],
            },
        ];
    },

    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "api.printplus.ge",
                pathname: "/storage/**",
            },
            {
                protocol: "https",
                hostname: "api.printplus.ge",
                pathname: "/uploads/**",
            },
        ],
    },
};

export default nextConfig;