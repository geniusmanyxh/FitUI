<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitMenu from '../menu.vue'
import FitMenuItem from '../menu-item.vue'
import FitSubMenu from '../sub-menu.vue'

// 测试宿主：item/submenu 注册注销（v-if）、受控 v-model 回流、嵌套子菜单、插槽自定义
const active = ref('home')
const showExtra = ref(true)
</script>

<template>
  <FitMenu v-model="active" data-testid="host-menu">
    <FitMenuItem index="home">
      <template #icon><span class="custom-icon">图</span></template>
      <span class="custom-label">首页</span>
    </FitMenuItem>
    <FitMenuItem v-if="showExtra" index="news" label="消息" />
    <FitSubMenu index="sys" label="系统">
      <FitMenuItem index="sys-a" label="基本" />
      <FitSubMenu index="sys-sec" label="安全">
        <FitMenuItem index="sys-sec-pwd" label="密码" />
      </FitSubMenu>
    </FitSubMenu>
  </FitMenu>
  <button class="toggle-extra" type="button" @click="showExtra = !showExtra">toggle</button>
  <span class="active-state">{{ active }}</span>
</template>
