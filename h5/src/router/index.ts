import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/explore' },
    { path: '/explore', name: 'explore', component: () => import('../pages/Explore.vue') },
    { path: '/spin', name: 'spin', component: () => import('../pages/Spin.vue') },
    { path: '/history', name: 'history', component: () => import('../pages/History.vue') },
    { path: '/about', name: 'about', component: () => import('../pages/About.vue') },
  ],
})

export default router
