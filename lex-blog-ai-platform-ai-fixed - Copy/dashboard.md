<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>AI BlogPro Dashboard</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "on-secondary": "#ffffff",
                        "secondary-fixed": "#dae2fd",
                        "primary": "#5441dc",
                        "on-error": "#ffffff",
                        "on-tertiary-container": "#fafff9",
                        "tertiary": "#006a48",
                        "inverse-on-surface": "#eff1f3",
                        "secondary-container": "#dae2fd",
                        "secondary-fixed-dim": "#bec6e0",
                        "on-primary": "#ffffff",
                        "inverse-primary": "#c6c0ff",
                        "on-tertiary-fixed": "#002113",
                        "on-error-container": "#93000a",
                        "surface-container-lowest": "#ffffff",
                        "on-primary-fixed-variant": "#3d22c6",
                        "surface-container-high": "#e6e8ea",
                        "background": "#f7f9fb",
                        "surface": "#f7f9fb",
                        "tertiary-container": "#00865c",
                        "surface-container": "#eceef0",
                        "on-primary-fixed": "#150066",
                        "surface-variant": "#e0e3e5",
                        "on-tertiary-fixed-variant": "#005236",
                        "tertiary-fixed": "#6ffbbe",
                        "on-background": "#191c1e",
                        "primary-fixed": "#e4dfff",
                        "on-secondary-fixed": "#131b2e",
                        "on-surface": "#191c1e",
                        "on-secondary-fixed-variant": "#3f465c",
                        "primary-container": "#6d5df6",
                        "inverse-surface": "#2d3133",
                        "outline-variant": "#c8c4d7",
                        "surface-container-highest": "#e0e3e5",
                        "primary-fixed-dim": "#c6c0ff",
                        "surface-bright": "#f7f9fb",
                        "on-tertiary": "#ffffff",
                        "tertiary-fixed-dim": "#4edea3",
                        "on-secondary-container": "#5c647a",
                        "surface-tint": "#5643de",
                        "on-surface-variant": "#474555",
                        "secondary": "#565e74",
                        "surface-dim": "#d8dadc",
                        "surface-container-low": "#f2f4f6",
                        "error": "#ba1a1a",
                        "on-primary-container": "#fffcff",
                        "outline": "#787586",
                        "error-container": "#ffdad6"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "sidebar_width": "280px",
                        "header_height": "64px",
                        "gutter": "24px",
                        "margin-desktop": "32px",
                        "base": "8px",
                        "container-max": "1440px",
                        "margin-mobile": "16px"
                    },
                    "fontFamily": {
                        "label-md": ["Inter"],
                        "body-lg": ["Inter"],
                        "label-sm": ["Inter"],
                        "headline-md": ["Inter"],
                        "headline-sm": ["Inter"],
                        "body-md": ["Inter"],
                        "body-sm": ["Inter"],
                        "display-lg": ["Inter"]
                    },
                    "fontSize": {
                        "label-md": ["12px", {"lineHeight": "16px", "letterSpacing": "0.05em", "fontWeight": "600"}],
                        "body-lg": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
                        "label-sm": ["11px", {"lineHeight": "14px", "fontWeight": "500"}],
                        "headline-md": ["24px", {"lineHeight": "32px", "letterSpacing": "-0.01em", "fontWeight": "600"}],
                        "headline-sm": ["18px", {"lineHeight": "28px", "fontWeight": "600"}],
                        "body-md": ["14px", {"lineHeight": "20px", "fontWeight": "400"}],
                        "body-sm": ["13px", {"lineHeight": "18px", "fontWeight": "400"}],
                        "display-lg": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "600"}]
                    }
                }
            }
        }
    </script>
<style>
        /* Base styles mapped to tokens */
        body {
            background-color: theme('colors.background');
            color: theme('colors.on-background');
        }
        
        /* Subtle grid pattern for hero */
        .bg-grid-pattern {
            background-image: linear-gradient(to right, theme('colors.outline-variant') 1px, transparent 1px),
                              linear-gradient(to bottom, theme('colors.outline-variant') 1px, transparent 1px);
            background-size: 24px 24px;
            background-color: theme('colors.surface-container-lowest');
        }

        /* Tonal layering & Elevation overrides */
        .card-elevation-2 {
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02), 0 2px 4px -2px rgba(0, 0, 0, 0.02);
        }

        /* Sparkline Animation */
        .dash-anim {
            stroke-dasharray: 100;
            stroke-dashoffset: 100;
            animation: dash 2s ease-in-out forwards;
        }
        @keyframes dash {
            to {
                stroke-dashoffset: 0;
            }
        }
    </style>
</head>
<body class="font-body-md text-body-md antialiased min-h-screen flex">
<!-- Shared Component: SideNavBar -->
<aside class="w-[280px] h-screen fixed left-0 top-0 border-r border-outline-variant bg-surface-container-low dark:bg-surface-container-lowest flex flex-col py-6 z-50">
<!-- Header -->
<div class="px-6 mb-8 flex items-center gap-3">
<div class="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-on-primary">
<span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
</div>
<div>
<h1 class="text-headline-md font-headline-md font-bold text-primary dark:text-primary-fixed tracking-tight">AI BlogPro</h1>
<p class="text-label-sm font-label-sm text-on-surface-variant">Enterprise AI Content</p>
</div>
</div>
<!-- Scrollable Nav Tabs -->
<nav class="flex-1 overflow-y-auto px-4 space-y-1">
<!-- Active Tab: Dashboard -->
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-primary-container/10 text-primary font-bold border-l-4 border-primary scale-95 transition-transform duration-150" href="#">
<span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">dashboard</span>
<span class="text-label-md font-label-md">Dashboard</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">edit_note</span>
<span class="text-label-md font-label-md">AI Writer</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">description</span>
<span class="text-label-md font-label-md">Templates</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">search_insights</span>
<span class="text-label-md font-label-md">Keyword Research</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">calendar_today</span>
<span class="text-label-md font-label-md">Content Planner</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">image</span>
<span class="text-label-md font-label-md">AI Images</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">article</span>
<span class="text-label-md font-label-md">Blogs</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">folder_open</span>
<span class="text-label-md font-label-md">Media Library</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">hub</span>
<span class="text-label-md font-label-md">Links &amp; Integrations</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">workspaces</span>
<span class="text-label-md font-label-md">Workspace</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">group</span>
<span class="text-label-md font-label-md">Team</span>
</a>
<a class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined">bar_chart</span>
<span class="text-label-md font-label-md">Analytics</span>
</a>
</nav>
<!-- CTA & Footer Tabs -->
<div class="px-6 mt-auto flex flex-col gap-4">
<button class="w-full h-11 bg-primary text-on-primary rounded-lg text-label-md font-label-md hover:bg-primary/90 transition-colors shadow-sm flex items-center justify-center gap-2">
<span class="material-symbols-outlined text-[18px]">bolt</span>
                Upgrade to Pro
            </button>
<div class="border-t border-outline-variant pt-4 space-y-1">
<a class="flex items-center gap-3 px-3 py-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined text-[20px]">payments</span>
<span class="text-label-sm font-label-sm">Billing &amp; Plan</span>
</a>
<a class="flex items-center gap-3 px-3 py-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-200" href="#">
<span class="material-symbols-outlined text-[20px]">settings</span>
<span class="text-label-sm font-label-sm">Settings</span>
</a>
</div>
</div>
</aside>
<!-- Main Content Canvas -->
<div class="ml-[280px] w-[calc(100%-280px)] flex flex-col min-h-screen bg-surface-bright">
<!-- Shared Component: TopNavBar -->
<header class="h-header_height sticky top-0 z-40 w-full flex justify-between items-center px-gutter border-b border-outline-variant bg-surface dark:bg-background transition-all">
<!-- Left: Search/Brand alignment context -->
<div class="flex items-center gap-4">
<div class="relative w-64 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 rounded-lg">
<span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
<input class="w-full h-10 pl-10 pr-4 bg-surface-container-low border border-outline-variant rounded-lg text-body-md font-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors" placeholder="Search blogs, keywords..." type="text"/>
</div>
</div>
<!-- Right: Actions -->
<div class="flex items-center gap-4">
<button class="h-9 px-4 bg-primary text-on-primary rounded-lg text-label-md font-label-md hover:bg-primary/90 transition-colors shadow-sm flex items-center gap-2">
<span class="material-symbols-outlined text-[18px]">add</span>
                    Create New
                </button>
<div class="flex items-center gap-1 border-l border-outline-variant pl-4 ml-2">
<button class="text-on-surface-variant hover:bg-surface-container-high rounded-full p-2 transition-all relative focus:ring-2 focus:ring-primary focus:ring-offset-2">
<span class="material-symbols-outlined">notifications</span>
<span class="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"></span>
</button>
<button class="text-on-surface-variant hover:bg-surface-container-high rounded-full p-2 transition-all focus:ring-2 focus:ring-primary focus:ring-offset-2">
<span class="material-symbols-outlined">help_outline</span>
</button>
<button class="ml-2 w-9 h-9 rounded-full overflow-hidden border border-outline-variant hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all">
<img alt="John Doe Profile" class="w-full h-full object-cover" data-alt="A clean, professional minimalist headshot avatar of a user named John Doe. The image uses a solid, high-contrast primary brand color background, specifically #5441dc purple, framing a sharp, legible white initial 'JD' in the center. The visual style is highly polished, flat-design UI corporate aesthetic, perfectly round, softly lit, and optimized for high-density SaaS application headers." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDclusxvIFxx7gHYUpLT4P0teE3xsQbMpRxLeX577enr1bMTjUxDMKLkCbJGbRzT54mDu1TPUmA1Ar6UGZs6hZS47a5CMsH7U1QExhv1UVpjGHHjqmEhlGztdH_Z515ZsdNKmvwBb7haIyatq0z8UcJonJlKZAzwpoCVHI7RJKQ4L3RKiorROalvcDPa948TKjwsuA7iND-mplA9MdRy2LxDPIFcxmprTGEnwHuAc5i__ZRnCatbnuquTmkAGKTtMHOOK9bT3YK7ic"/>
</button>
</div>
</div>
</header>
<!-- Main Dashboard Content -->
<main class="flex-1 p-gutter space-y-6 max-w-container-max mx-auto w-full">
<!-- Welcome Section -->
<section class="relative overflow-hidden rounded-xl bg-surface-container-lowest border border-outline-variant card-elevation-2 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
<div class="absolute inset-0 opacity-[0.03] pointer-events-none bg-grid-pattern"></div>
<div class="relative z-10">
<div class="flex items-center gap-3 mb-2">
<h2 class="text-display-lg font-display-lg text-on-surface">Welcome Back, John</h2>
<span class="px-2.5 py-1 bg-tertiary-container/10 text-tertiary-container text-label-sm font-label-sm rounded-md border border-tertiary-container/20 flex items-center gap-1">
<span class="material-symbols-outlined text-[14px]">stars</span> Agency Pro
                        </span>
</div>
<p class="text-body-lg font-body-lg text-on-surface-variant">Here's what's happening with your content pipeline today.</p>
<div class="flex items-center gap-6 mt-6">
<div>
<p class="text-label-sm font-label-sm text-on-surface-variant uppercase tracking-wider">Available Credits</p>
<p class="text-headline-md font-headline-md text-on-surface mt-1">125,400 <span class="text-body-sm font-body-sm text-tertiary ml-1">+12k this month</span></p>
</div>
<div class="w-px h-10 bg-outline-variant"></div>
<div>
<p class="text-label-sm font-label-sm text-on-surface-variant uppercase tracking-wider">Total Blogs Live</p>
<p class="text-headline-md font-headline-md text-on-surface mt-1">312 <span class="text-body-sm font-body-sm text-tertiary ml-1">+24 this week</span></p>
</div>
</div>
</div>
<div class="relative z-10 shrink-0">
<button class="h-12 px-6 bg-primary text-on-primary rounded-lg text-label-md font-label-md hover:bg-primary/90 transition-all shadow-md hover:shadow-lg flex items-center gap-2 transform hover:-translate-y-0.5">
<span class="material-symbols-outlined">edit_square</span>
                        Generate New Blog
                    </button>
</div>
</section>
<!-- KPI Row -->
<section class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
<!-- KPI Card 1 -->
<div class="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 card-elevation-2 flex flex-col justify-between h-[120px]">
<div class="flex justify-between items-start">
<div>
<p class="text-label-sm font-label-sm text-on-surface-variant uppercase">Blogs Generated</p>
<h3 class="text-headline-md font-headline-md text-on-surface mt-1">1,248</h3>
</div>
<div class="flex items-center gap-1 bg-tertiary-container/10 text-tertiary-container px-2 py-1 rounded text-label-sm font-label-sm">
<span class="material-symbols-outlined text-[14px]">trending_up</span> +18%
                        </div>
</div>
<div class="h-8 mt-4">
<svg class="w-full h-full" preserveaspectratio="none" viewbox="0 0 100 30">
<path class="text-primary dash-anim" d="M0,25 Q10,20 20,25 T40,15 T60,20 T80,5 T100,10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"></path>
</svg>
</div>
</div>
<!-- KPI Card 2 -->
<div class="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 card-elevation-2 flex flex-col justify-between h-[120px]">
<div class="flex justify-between items-start">
<div>
<p class="text-label-sm font-label-sm text-on-surface-variant uppercase">Avg SEO Score</p>
<h3 class="text-headline-md font-headline-md text-on-surface mt-1">91<span class="text-body-md font-body-md text-on-surface-variant">/100</span></h3>
</div>
<div class="flex items-center gap-1 bg-tertiary-container/10 text-tertiary-container px-2 py-1 rounded text-label-sm font-label-sm">
<span class="material-symbols-outlined text-[14px]">trending_up</span> +6%
                        </div>
</div>
<div class="h-8 mt-4">
<svg class="w-full h-full" preserveaspectratio="none" viewbox="0 0 100 30">
<path class="text-tertiary dash-anim" d="M0,20 L20,18 L40,15 L60,10 L80,8 L100,5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"></path>
</svg>
</div>
</div>
<!-- KPI Card 3 -->
<div class="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 card-elevation-2 flex flex-col justify-between h-[120px]">
<div class="flex justify-between items-start">
<div>
<p class="text-label-sm font-label-sm text-on-surface-variant uppercase">Organic Traffic</p>
<h3 class="text-headline-md font-headline-md text-on-surface mt-1">128.4K</h3>
</div>
<div class="flex items-center gap-1 bg-tertiary-container/10 text-tertiary-container px-2 py-1 rounded text-label-sm font-label-sm">
<span class="material-symbols-outlined text-[14px]">trending_up</span> +24%
                        </div>
</div>
<div class="h-8 mt-4">
<svg class="w-full h-full" preserveaspectratio="none" viewbox="0 0 100 30">
<path class="text-primary dash-anim" d="M0,28 C20,28 30,15 50,20 S80,5 100,2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"></path>
</svg>
</div>
</div>
<!-- KPI Card 4 -->
<div class="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 card-elevation-2 flex flex-col justify-between h-[120px]">
<div class="flex justify-between items-start">
<div>
<p class="text-label-sm font-label-sm text-on-surface-variant uppercase">AI Spend (Tokens)</p>
<h3 class="text-headline-md font-headline-md text-on-surface mt-1">$842</h3>
</div>
<div class="flex items-center gap-1 bg-secondary-container text-on-secondary-container px-2 py-1 rounded text-label-sm font-label-sm">
<span class="material-symbols-outlined text-[14px]">trending_down</span> -12%
                        </div>
</div>
<div class="h-8 mt-4 flex items-end gap-1">
<!-- Bar chart mockup -->
<div class="w-full bg-primary/20 h-[60%] rounded-t-sm"></div>
<div class="w-full bg-primary/40 h-[80%] rounded-t-sm"></div>
<div class="w-full bg-primary/60 h-[40%] rounded-t-sm"></div>
<div class="w-full bg-primary/80 h-[90%] rounded-t-sm"></div>
<div class="w-full bg-primary h-[50%] rounded-t-sm"></div>
<div class="w-full bg-secondary-fixed-dim h-[30%] rounded-t-sm"></div>
</div>
</div>
</section>
<!-- Analytics Row (70/30) -->
<section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
<!-- Main Chart (70%) -->
<div class="lg:col-span-8 bg-surface-container-lowest rounded-xl border border-outline-variant card-elevation-2 p-6">
<div class="flex justify-between items-center border-b border-outline-variant pb-4 mb-4">
<div>
<h3 class="text-headline-sm font-headline-sm text-on-surface">Content Performance</h3>
<p class="text-body-sm font-body-sm text-on-surface-variant">Correlation between output and traffic</p>
</div>
<div class="flex bg-surface-container p-1 rounded-lg border border-outline-variant/50">
<button class="px-3 py-1 text-label-sm font-label-sm rounded-md text-on-surface-variant hover:text-on-surface transition-colors">7d</button>
<button class="px-3 py-1 text-label-sm font-label-sm rounded-md bg-surface-container-lowest text-on-surface shadow-sm border border-outline-variant/30">30d</button>
<button class="px-3 py-1 text-label-sm font-label-sm rounded-md text-on-surface-variant hover:text-on-surface transition-colors">90d</button>
</div>
</div>
<!-- Chart Placeholder -->
<div class="relative h-[280px] w-full flex flex-col justify-end">
<!-- Grid lines -->
<div class="absolute inset-0 flex flex-col justify-between">
<div class="border-t border-outline-variant/40 w-full h-0"></div>
<div class="border-t border-outline-variant/40 w-full h-0"></div>
<div class="border-t border-outline-variant/40 w-full h-0"></div>
<div class="border-t border-outline-variant/40 w-full h-0"></div>
<div class="border-t border-outline-variant/40 w-full h-0"></div>
</div>
<!-- SVG Line graph representing traffic -->
<svg class="absolute inset-0 h-[260px] w-full" preserveaspectratio="none" viewbox="0 0 100 100">
<!-- Gradient fill for line -->
<defs>
<lineargradient id="chart-grad" x1="0" x2="0" y1="0" y2="1">
<stop offset="0%" stop-color="var(--color-primary-container)" stop-opacity="0.2"></stop>
<stop offset="100%" stop-color="var(--color-primary-container)" stop-opacity="0"></stop>
</lineargradient>
</defs>
<path class="opacity-50" d="M0,80 Q10,70 20,75 T40,40 T60,50 T80,20 T100,10 L100,100 L0,100 Z" fill="url(#chart-grad)"></path>
<path class="text-primary dash-anim" d="M0,80 Q10,70 20,75 T40,40 T60,50 T80,20 T100,10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path>
</svg>
<!-- X-axis labels -->
<div class="flex justify-between w-full mt-4 text-label-sm font-label-sm text-on-surface-variant px-2">
<span>Mar 1</span>
<span>Mar 8</span>
<span>Mar 15</span>
<span>Mar 22</span>
<span>Mar 29</span>
</div>
</div>
</div>
<!-- Activity Feed (30%) -->
<div class="lg:col-span-4 bg-surface-container-lowest rounded-xl border border-outline-variant card-elevation-2 p-6 flex flex-col h-full">
<div class="border-b border-outline-variant pb-4 mb-4">
<h3 class="text-headline-sm font-headline-sm text-on-surface">Recent Activity</h3>
</div>
<div class="flex-1 overflow-y-auto relative">
<!-- Timeline Line -->
<div class="absolute left-[11px] top-2 bottom-2 w-px bg-surface-variant"></div>
<ul class="space-y-6 relative z-10">
<!-- Feed Item 1 -->
<li class="flex gap-4 relative">
<div class="w-6 h-6 rounded-full bg-primary-container flex items-center justify-center shrink-0 border-2 border-surface-container-lowest mt-0.5">
<span class="material-symbols-outlined text-[12px] text-on-primary-container">edit</span>
</div>
<div>
<p class="text-body-sm font-body-sm text-on-surface"><span class="font-semibold">Blog Generated:</span> "10 SaaS Trends in 2024"</p>
<p class="text-label-sm font-label-sm text-on-surface-variant mt-1">2 mins ago</p>
</div>
</li>
<!-- Feed Item 2 -->
<li class="flex gap-4 relative">
<div class="w-6 h-6 rounded-full bg-tertiary-container flex items-center justify-center shrink-0 border-2 border-surface-container-lowest mt-0.5">
<span class="material-symbols-outlined text-[12px] text-on-tertiary-container">publish</span>
</div>
<div>
<p class="text-body-sm font-body-sm text-on-surface"><span class="font-semibold">WordPress Published:</span> "Ultimate Guide to Next.js"</p>
<p class="text-label-sm font-label-sm text-on-surface-variant mt-1">1 hour ago</p>
</div>
</li>
<!-- Feed Item 3 -->
<li class="flex gap-4 relative">
<div class="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center shrink-0 border-2 border-surface-container-lowest mt-0.5">
<span class="material-symbols-outlined text-[12px] text-on-secondary-container">image</span>
</div>
<div>
<p class="text-body-sm font-body-sm text-on-surface"><span class="font-semibold">Image Created:</span> Hero graphic for "React Hooks"</p>
<p class="text-label-sm font-label-sm text-on-surface-variant mt-1">3 hours ago</p>
</div>
</li>
<!-- Feed Item 4 -->
<li class="flex gap-4 relative">
<div class="w-6 h-6 rounded-full bg-surface-container-highest flex items-center justify-center shrink-0 border-2 border-surface-container-lowest mt-0.5">
<span class="material-symbols-outlined text-[12px] text-on-surface">forum</span>
</div>
<div>
<p class="text-body-sm font-body-sm text-on-surface"><span class="font-semibold">Team Comment:</span> Sarah reviewed draft.</p>
<p class="text-label-sm font-label-sm text-on-surface-variant mt-1">5 hours ago</p>
</div>
</li>
</ul>
</div>
</div>
</section>
<!-- Quick Actions Grid (8 cards) -->
<section>
<h3 class="text-headline-sm font-headline-sm text-on-surface mb-4">Quick Actions</h3>
<div class="grid grid-cols-2 md:grid-cols-4 gap-4">
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">edit_square</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">Generate Blog</span>
</button>
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">search_insights</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">Keyword Research</span>
</button>
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">account_tree</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">Content Cluster</span>
</button>
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">troubleshoot</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">SEO Audit</span>
</button>
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">image</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">Generate Images</span>
</button>
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">query_stats</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">Competitor Analysis</span>
</button>
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">calendar_clock</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">Schedule Content</span>
</button>
<button class="bg-surface-container-lowest border border-outline-variant hover:border-primary/50 hover:bg-primary-container/5 rounded-xl p-4 flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 card-elevation-2 group text-left">
<div class="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">publish</span>
</div>
<span class="text-label-md font-label-md text-on-surface group-hover:text-primary transition-colors">Import Content</span>
</button>
</div>
</section>
<!-- Top Performing Blogs Table -->
<section class="bg-surface-container-lowest rounded-xl border border-outline-variant card-elevation-2 overflow-hidden">
<div class="px-6 py-5 border-b border-outline-variant flex justify-between items-center bg-surface-bright/50">
<h3 class="text-headline-sm font-headline-sm text-on-surface">Top Performing Blogs</h3>
<button class="text-label-md font-label-md text-primary hover:text-primary-fixed-variant transition-colors flex items-center gap-1">
                        View All <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
</button>
</div>
<div class="overflow-x-auto">
<table class="w-full text-left border-collapse">
<thead>
<tr class="bg-surface-container-low border-b border-outline-variant">
<th class="px-6 py-3 text-label-md font-label-md text-on-surface-variant font-medium">Title</th>
<th class="px-6 py-3 text-label-md font-label-md text-on-surface-variant font-medium">SEO Score</th>
<th class="px-6 py-3 text-label-md font-label-md text-on-surface-variant font-medium">Words</th>
<th class="px-6 py-3 text-label-md font-label-md text-on-surface-variant font-medium">Status</th>
<th class="px-6 py-3 text-label-md font-label-md text-on-surface-variant font-medium">Date</th>
<th class="px-6 py-3 text-label-md font-label-md text-on-surface-variant font-medium text-right">Actions</th>
</tr>
</thead>
<tbody class="divide-y divide-outline-variant/50">
<!-- Row 1 -->
<tr class="hover:bg-surface-container-lowest/80 transition-colors group">
<td class="px-6 py-4 text-body-md font-body-md text-on-surface font-medium max-w-[300px] truncate">10 Micro-SaaS Ideas for 2024</td>
<td class="px-6 py-4">
<span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-tertiary-container/10 text-tertiary font-label-md text-label-md border border-tertiary/20">98</span>
</td>
<td class="px-6 py-4 text-body-md font-body-md text-on-surface-variant">2,450</td>
<td class="px-6 py-4">
<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-container/10 text-tertiary-container text-label-sm font-label-sm">
<span class="w-1.5 h-1.5 rounded-full bg-tertiary-container"></span> Published
                                    </span>
</td>
<td class="px-6 py-4 text-body-sm font-body-sm text-on-surface-variant">Oct 12, 2023</td>
<td class="px-6 py-4 text-right">
<button class="text-on-surface-variant hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100"><span class="material-symbols-outlined text-[20px]">edit</span></button>
<button class="text-on-surface-variant hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100"><span class="material-symbols-outlined text-[20px]">open_in_new</span></button>
</td>
</tr>
<!-- Row 2 -->
<tr class="hover:bg-surface-container-lowest/80 transition-colors group">
<td class="px-6 py-4 text-body-md font-body-md text-on-surface font-medium max-w-[300px] truncate">How to scale React Native apps</td>
<td class="px-6 py-4">
<span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-tertiary-container/10 text-tertiary font-label-md text-label-md border border-tertiary/20">94</span>
</td>
<td class="px-6 py-4 text-body-md font-body-md text-on-surface-variant">1,820</td>
<td class="px-6 py-4">
<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container/10 text-primary text-label-sm font-label-sm">
<span class="w-1.5 h-1.5 rounded-full bg-primary"></span> Scheduled
                                    </span>
</td>
<td class="px-6 py-4 text-body-sm font-body-sm text-on-surface-variant">Oct 14, 2023</td>
<td class="px-6 py-4 text-right">
<button class="text-on-surface-variant hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100"><span class="material-symbols-outlined text-[20px]">edit</span></button>
<button class="text-on-surface-variant hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100"><span class="material-symbols-outlined text-[20px]">open_in_new</span></button>
</td>
</tr>
<!-- Row 3 -->
<tr class="hover:bg-surface-container-lowest/80 transition-colors group">
<td class="px-6 py-4 text-body-md font-body-md text-on-surface font-medium max-w-[300px] truncate">AI in Marketing: Complete Guide</td>
<td class="px-6 py-4">
<span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container-highest text-on-surface font-label-md text-label-md border border-outline-variant">72</span>
</td>
<td class="px-6 py-4 text-body-md font-body-md text-on-surface-variant">3,100</td>
<td class="px-6 py-4">
<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface-variant text-label-sm font-label-sm">
<span class="w-1.5 h-1.5 rounded-full bg-outline"></span> Draft
                                    </span>
</td>
<td class="px-6 py-4 text-body-sm font-body-sm text-on-surface-variant">Oct 15, 2023</td>
<td class="px-6 py-4 text-right">
<button class="text-on-surface-variant hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100"><span class="material-symbols-outlined text-[20px]">edit</span></button>
<button class="text-on-surface-variant hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100"><span class="material-symbols-outlined text-[20px]">open_in_new</span></button>
</td>
</tr>
</tbody>
</table>
</div>
</section>
<!-- Widget Row (3-col) -->
<section class="grid grid-cols-1 md:grid-cols-3 gap-6">
<!-- SEO Health -->
<div class="bg-surface-container-lowest rounded-xl border border-outline-variant card-elevation-2 p-6 flex flex-col items-center justify-center">
<h3 class="text-headline-sm font-headline-sm text-on-surface w-full text-left mb-6">Site SEO Health</h3>
<div class="relative w-32 h-32 flex items-center justify-center mb-6">
<svg class="w-full h-full transform -rotate-90" viewbox="0 0 100 100">
<!-- Background circle -->
<circle class="text-surface-variant" cx="50" cy="50" fill="none" r="45" stroke="currentColor" stroke-width="8"></circle>
<!-- Progress circle -->
<circle class="text-tertiary" cx="50" cy="50" fill="none" r="45" stroke="currentColor" stroke-dasharray="282.7" stroke-dashoffset="22.6" stroke-linecap="round" stroke-width="8"></circle>
</svg>
<div class="absolute inset-0 flex flex-col items-center justify-center">
<span class="text-display-lg font-display-lg text-on-surface font-bold">92</span>
<span class="text-label-sm font-label-sm text-tertiary">Excellent</span>
</div>
</div>
<ul class="w-full space-y-2">
<li class="flex items-center justify-between text-body-sm font-body-sm">
<span class="flex items-center gap-2 text-on-surface"><span class="material-symbols-outlined text-tertiary text-[16px]">check_circle</span> Core Web Vitals</span>
<span class="text-on-surface-variant">Pass</span>
</li>
<li class="flex items-center justify-between text-body-sm font-body-sm">
<span class="flex items-center gap-2 text-on-surface"><span class="material-symbols-outlined text-tertiary text-[16px]">check_circle</span> Mobile Usability</span>
<span class="text-on-surface-variant">Pass</span>
</li>
<li class="flex items-center justify-between text-body-sm font-body-sm">
<span class="flex items-center gap-2 text-on-surface"><span class="material-symbols-outlined text-error text-[16px]">error</span> Broken Links</span>
<span class="text-error font-medium">3 found</span>
</li>
</ul>
</div>
<!-- Keyword Opportunities -->
<div class="bg-surface-container-lowest rounded-xl border border-outline-variant card-elevation-2 p-6 flex flex-col h-[380px]">
<div class="flex justify-between items-center mb-4 border-b border-outline-variant pb-4">
<h3 class="text-headline-sm font-headline-sm text-on-surface">Keyword Opps</h3>
<span class="material-symbols-outlined text-on-surface-variant text-[20px]">trending_up</span>
</div>
<div class="flex-1 overflow-y-auto">
<table class="w-full text-left">
<thead>
<tr>
<th class="pb-2 text-label-sm font-label-sm text-on-surface-variant font-medium">Keyword</th>
<th class="pb-2 text-label-sm font-label-sm text-on-surface-variant font-medium text-right">Vol</th>
<th class="pb-2 text-label-sm font-label-sm text-on-surface-variant font-medium text-right">KD</th>
</tr>
</thead>
<tbody class="text-body-sm font-body-sm">
<tr class="border-b border-outline-variant/30 hover:bg-surface-container-low transition-colors">
<td class="py-2.5 text-on-surface font-medium">b2b saas marketing</td>
<td class="py-2.5 text-on-surface-variant text-right">12K</td>
<td class="py-2.5 text-tertiary text-right font-medium">42</td>
</tr>
<tr class="border-b border-outline-variant/30 hover:bg-surface-container-low transition-colors">
<td class="py-2.5 text-on-surface font-medium">ai writers 2024</td>
<td class="py-2.5 text-on-surface-variant text-right">8.5K</td>
<td class="py-2.5 text-tertiary text-right font-medium">38</td>
</tr>
<tr class="border-b border-outline-variant/30 hover:bg-surface-container-low transition-colors">
<td class="py-2.5 text-on-surface font-medium">content automation tools</td>
<td class="py-2.5 text-on-surface-variant text-right">5.2K</td>
<td class="py-2.5 text-tertiary text-right font-medium">25</td>
</tr>
<tr class="hover:bg-surface-container-low transition-colors">
<td class="py-2.5 text-on-surface font-medium">seo workflows</td>
<td class="py-2.5 text-on-surface-variant text-right">3.1K</td>
<td class="py-2.5 text-tertiary text-right font-medium">18</td>
</tr>
</tbody>
</table>
</div>
<button class="mt-4 w-full py-2 border border-outline-variant rounded-lg text-label-md font-label-md text-on-surface hover:bg-surface-container-low transition-colors">View All Keywords</button>
</div>
<!-- AI Insights -->
<div class="bg-surface-container-lowest rounded-xl border border-outline-variant card-elevation-2 p-6 flex flex-col h-[380px] bg-gradient-to-b from-primary-container/5 to-transparent">
<div class="flex items-center gap-2 mb-4 border-b border-outline-variant pb-4">
<span class="material-symbols-outlined text-primary" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
<h3 class="text-headline-sm font-headline-sm text-on-surface">AI Insights</h3>
</div>
<ul class="space-y-4 flex-1 overflow-y-auto pr-2">
<li class="flex gap-3 items-start">
<div class="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0"></div>
<p class="text-body-sm font-body-sm text-on-surface">Your "SaaS Marketing" cluster is gaining traction. Recommend writing 3 supporting articles this week to boost authority.</p>
</li>
<li class="flex gap-3 items-start">
<div class="w-1.5 h-1.5 rounded-full bg-tertiary mt-1.5 shrink-0"></div>
<p class="text-body-sm font-body-sm text-on-surface">Historical data suggests publishing on Tuesdays at 9 AM PST yields 15% higher initial engagement.</p>
</li>
<li class="flex gap-3 items-start">
<div class="w-1.5 h-1.5 rounded-full bg-secondary mt-1.5 shrink-0"></div>
<p class="text-body-sm font-body-sm text-on-surface">2 older posts are dropping in rank. Consider running an SEO refresh using the "Content Update" template.</p>
</li>
</ul>
</div>
</section>
</main>
</div>
</body></html>