import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
    appName: 'literacy-test',
    brand: {
        displayName: '생존 문해력 테스트',
        primaryColor: '#000000', // 깔끔한 화이트/그레이 톤이므로 기본은 블랙
        icon: 'https://static.toss.im/icons/png/4x/icon-magnifier-mono.png', // 돋보기 아이콘 (임시)
        bridgeColorMode: 'basic',
    },
    web: {
        host: '0.0.0.0',
        port: 5173,
        commands: {
            dev: 'vite',
            build: 'vite build',
        },
    },
    permissions: [],
    webViewProps: {
        type: 'game', // 게임 형태의 테스트
    },
    outdir: 'dist',
});
