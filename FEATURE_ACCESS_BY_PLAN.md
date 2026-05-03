# Feature Access by Subscription Plan

## Overview
This document outlines which dashboard features users can access based on their subscription tier (Basic, Premium, or Enterprise).

---

## 📊 Pricing Plans

### **Basic Plan**
- **Monthly**: $40
- **Yearly**: $400 (save $80)

### **Premium Plan** ⭐ Most Popular
- **Monthly**: $99
- **Yearly**: $990 (save $198)

### **Enterprise Plan**
- **Monthly**: $6,000
- **Yearly**: $60,000 (save $12,000)

---

## 🔓 Feature Access Matrix

### **Core Dashboard Features** (All Plans)

| Feature | Basic | Premium | Enterprise | Location |
|---------|-------|---------|------------|----------|
| Dashboard Home | ✅ | ✅ | ✅ | `/dashboard` |
| DNA Upload | ✅ | ✅ | ✅ | Dashboard home |
| DNA Results (All Tabs) | ✅ | ✅ | ✅ | `/dashboard/results` |
| Genetic Map | ✅ | ✅ | ✅ | `/dashboard/map` |
| Settings | ✅ | ✅ | ✅ | `/dashboard/settings` |

### **Health & Genetics Features** (All Plans)

| Feature | Basic | Premium | Enterprise |
|---------|-------|---------|------------|
| Drug Response | ✅ | ✅ | ✅ |
| Reproductive Health | ✅ | ✅ | ✅ |
| Exercise Genomics | ✅ | ✅ | ✅ |
| Environmental Sensitivity | ✅ | ✅ | ✅ |
| Longevity & Aging | ✅ | ✅ | ✅ |
| Food Sensitivities | ✅ | ✅ | ✅ |

---

### **Premium Features** (Premium & Enterprise Only)

| Feature | Basic | Premium | Enterprise | Location |
|---------|-------|---------|------------|----------|
| Analytics Dashboard | ❌ | ✅ | ✅ | `/dashboard/analytics` |
| DNA Playground | ❌ | ✅ | ✅ | `/dashboard/dna-playground` |
| Fitness Recommendations | ❌ | ✅ | ✅ | Results section |
| Nutrition Advice | ❌ | ✅ | ✅ | `/nutrition` |
| Full Ancestry Analysis | ❌ | ✅ | ✅ | Results section |
| PDF Download | ❌ | ✅ | ✅ | Export feature |

---

### **Enterprise Features** (Enterprise Only)

| Feature | Basic | Premium | Enterprise | Location |
|---------|-------|---------|------------|----------|
| Experiments | ❌ | ❌ | ✅ | `/dashboard/experiments` |
| Comparison Tools | ❌ | ❌ | ✅ | `/dashboard/comparison` |
| Templates | ❌ | ❌ | ✅ | `/dashboard/templates` |
| Community Access | ❌ | ❌ | ✅ | `/community` |

---

## 🎯 Dashboard Navigation Behavior

### **Locked Features**
When users try to access features they don't have access to:
- A **lock icon** 🔒 appears next to the feature name in the sidebar
- Clicking on locked features redirects to `/pricing` page
- Tooltip shows "(Upgrade)" or "(Enterprise)" message

### **Available Features**
- Features included in the user's plan are fully clickable
- No lock icon displayed
- Direct navigation to the feature page

---

## 📱 Dashboard Sections

### **Main Navigation** (Sidebar)
1. **Dashboard** - Overview and quick stats
2. **DNA Results** - Complete genetic analysis
3. **Genetic Map** - Visual chromosome view
4. **Analytics** - 🔒 Premium+
5. **Playground** - 🔒 Premium+
6. **Settings** - Account settings

### **More Menu** (Collapsed by default)
1. **Experiments** - 🔒 Enterprise only
2. **Comparison** - 🔒 Enterprise only
3. **Templates** - 🔒 Enterprise only

---

## 🔐 Access Control Implementation

### **Feature Mapping**
The system uses `FEATURE_ACCESS` object in `src/utils/feature-access.ts`:

```typescript
FEATURE_MAP = {
  '/dashboard': 'dashboard',
  '/dashboard/results': 'dna_results',
  '/dashboard/map': 'genetic_map',
  '/dashboard/analytics': 'analytics',
  '/dashboard/dna-playground': 'playground',
  '/dashboard/settings': 'settings',
  '/dashboard/experiments': 'experiments',
  '/dashboard/comparison': 'comparison',
  '/dashboard/templates': 'templates',
}
```

### **Middleware Protection**
Protected routes in `src/middleware/subscription-check.ts`:
- `/fitness` → requires `fitness_recommendations`
- `/nutrition` → requires `nutrition_advice`
- `/community` → requires `community_access`
- `/dashboard/analytics` → requires `analytics`

Users without proper subscription are redirected to:
- `/sign-in` if not authenticated
- `/pricing` if lacking required plan

---

## 💡 Key Insights

### **Basic Plan Users Get:**
- Full DNA analysis and results
- All health-related genetic insights
- Genetic map visualization
- Core dashboard functionality

### **Premium Adds:**
- Advanced analytics and visualizations
- Interactive DNA playground
- Personalized fitness & nutrition recommendations
- PDF export capability
- Enhanced ancestry features

### **Enterprise Adds:**
- Research tools (Experiments)
- Comparison capabilities
- Template system
- Community features
- Ideal for organizations and research teams

---

## 🚀 Upgrade Path

Users can upgrade their plan at any time by:
1. Clicking on locked features (redirects to pricing)
2. Visiting `/pricing` directly
3. Clicking "Upgrade" in their profile/settings

The pricing page shows all three tiers with clear feature comparisons and allows users to choose monthly or yearly billing cycles.
