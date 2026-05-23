# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## 项目概述

AI 拍照识物与智能比价购物助手，通过 AI 技术打通“识别 -> 检索 -> 决策”链路。

核心功能：拍照识物 -> 智能建议 -> 自然语言筛选 -> 跨平台比价。

---

## AI 开发入口

本项目采用文档驱动的 AI 全栈开发。开始任何代码任务前，先阅读：

1. `docs/README.md`
2. `docs/ai_development_guide.md`
3. `docs/task_backlog.md`
4. `docs/development_plan.md`
5. 当前任务相关专项文档

完成任务后必须更新：

- `docs/task_backlog.md`：任务状态、验证结果、下一步。
- 相关设计文档：API、数据模型、AI 流程、Prompt、目录结构等。
- `docs/decision_log.md`：记录架构、接口、数据、AI 相关的重要取舍。

---

## 文档索引

| 文档 | 内容 |
|-----|------|
| `docs/ai_development_guide.md` | AI 自主开发工作协议 |
| `docs/task_backlog.md` | 当前任务看板 |
| `docs/acceptance_checklist.md` | 验收清单 |
| `docs/decision_log.md` | 决策记录 |
| `docs/environment_setup.md` | 环境配置总览 |
| `docs/tech_stack.md` | 技术栈 |
| `docs/architecture.md` | 系统架构与分层设计 |
| `docs/project_structure.md` | 项目目录结构 |
| `docs/ai_pipeline.md` | AI 任务编排流程 |
| `docs/prompt_design.md` | Prompt 模板设计 |
| `docs/data_design.md` | 数据模型与模拟数据 |
| `docs/api_design.md` | API 端点设计 |
| `docs/functional_requirements.md` | 功能需求 |
| `docs/development_plan.md` | 阶段开发计划 |
| `docs/deployment.md` | 部署方案 |
| `docs/flutter_setup.md` | Flutter 环境配置 |

---

## 技术栈

| 层级 | 技术 |
|-----|------|
| 客户端 | Flutter 3.24+（Android APK + Flutter Web） |
| 后端 | Node.js 20.x + TypeScript + Express |
| 数据库 | PostgreSQL + Prisma |
| AI 服务 | 火山引擎（豆包视觉 + 豆包大模型） |

---

## 重要约束

### 允许

- 使用火山引擎 AI 服务。
- 使用模拟数据作为主要演示数据源。
- 预留合法真实 API 适配器。
- 在无密钥环境下提供 Mock AI 和 Mock 数据闭环。

### 禁止

- 禁用端侧 AI SDK，所有 AI 计算必须在云端后端链路完成。
- 禁止非法数据采集，不得编写网络爬虫。
- 禁止硬编码密钥，API 密钥必须通过环境变量管理。

---

## 项目结构

```text
D:\AI_byte_class\
├── docs/              # 设计文档与 AI 开发协议
├── flutter_app/       # Flutter 客户端（待创建）
├── backend/           # Node.js 后端（待创建）
├── data/              # 模拟数据（待创建）
├── prompts/           # Prompt 模板（待创建）
└── scripts/           # 工具脚本（待创建）
```

---

## 开发优先级

P0：拍照识物、智能建议卡片、自然语言筛选、Mock 可演示闭环。

P1：商品列表展示增强、跨平台比价、属性修正、部署交付。

---

## 下一步

按 `docs/task_backlog.md` 执行当前最高优先级任务。当前推荐顺序：

1. 创建 Node.js 后端项目。
2. 创建 Flutter 项目。
3. 生成 Mock 商品数据。
4. 实现后端 Mock API 闭环。
5. 实现 Flutter 演示闭环。
