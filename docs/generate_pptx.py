import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

BG = RGBColor(8, 8, 8)
WHITE = RGBColor(255, 255, 255)
BLUE = RGBColor(37, 99, 255)
GRAY = RGBColor(161, 161, 170)

slides_data = [
    ('SPENDSMART', 'Make every rupee count.\nATLAS Hackathon 2026 | EC1 – Economics: Student Budget Coach\nBuilt by Sagar Jha'),
    ('Problem Statement', 'Students overspend on small, recurring expenses and often lack savings habits.\nWithout visibility, monthly allowances disappear before month-end.'),
    ('Target Audience', '• School & College Students (India-first, multi-currency)\n• Hostelers & commuters managing monthly allowances\n• Students seeking simple, private financial guidance'),
    ('Existing Problem & Opportunity', '• Most finance apps are built for salaried adults or require bank logins.\n• Students need a lightweight, privacy-first coach that turns daily tracking into habits.'),
    ('SpendSmart Solution', 'An AI-powered student budget coach that:\n1. Categorises expenses automatically\n2. Helps users set & track savings goals\n3. Delivers weekly spending reports & reminders'),
    ('Main Features', '• Expense Management (Search, Filter, Sort, Multi-currency)\n• Smart Monthly Budget Planner with Category Limits\n• Savings Goals with Suggested Weekly Contributions\n• Emergency Expense Planner & Healthy Gamification'),
    ('Product Architecture', '• Frontend: React 19, TypeScript, Vite, Tailwind CSS, Recharts\n• Backend: Node.js, Express, TypeScript, Mongoose, Zod\n• Database: MongoDB Atlas with strict per-user isolation\n• Single-Service Deployment on Render'),
    ('AI Implementation', '• Official Google Gemini SDK (@google/genai, gemini-3.5-flash-lite)\n• Structured JSON expense categorisation + rule-based fallback\n• Context-aware SpendSmart AI grounded in user DB records'),
    ('Privacy & Security', '• Zero bank passwords, card numbers, or Gmail scanning\n• 6-digit Email OTP verification (Brevo HTTP API, 3-attempt limit) + Google OAuth\n• httpOnly JWT cookies, Helmet, CORS, and rate limiting'),
    ('Innovation & Differentiation', '• Transparent AI: Clear confidence & fallback indicators\n• Behavioural Design: Healthy habit badges, never extreme restriction\n• Multi-currency conversion via Frankfurter (ECB reference rates)'),
    ('Social Impact', '• Empowers students to build lifelong financial discipline\n• Reduces end-of-month financial stress\n• Accessible across mobile and desktop devices'),
    ('Future Roadmap', '• Shared student group/hostel expense splitting\n• Campus-specific financial literacy modules\n• Offline-first PWA support'),
    ('Live Demo', 'Live URL: https://spendsmart-zwd9.onrender.com\nGitHub: https://github.com/Sagar01-ok/ATLAS-Hackathon-2026'),
    ('Thank You', 'Your money deserves a smarter plan.\nSpendSmart — ATLAS Hackathon 2026'),
]

for title, body in slides_data:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    bg = slide.background.fill
    bg.solid()
    bg.fore_color.rgb = BG

    tb = slide.shapes.add_textbox(Inches(1), Inches(1.2), Inches(11.3), Inches(1.2))
    tf = tb.text_frame
    p = tf.paragraphs[0]
    p.text = title.upper()
    p.font.size = Pt(40)
    p.font.bold = True
    p.font.color.rgb = BLUE if title == 'SPENDSMART' else WHITE

    tb2 = slide.shapes.add_textbox(Inches(1), Inches(2.7), Inches(11.3), Inches(4.0))
    tf2 = tb2.text_frame
    tf2.word_wrap = True
    p2 = tf2.paragraphs[0]
    p2.text = body
    p2.font.size = Pt(24)
    p2.font.color.rgb = GRAY

# Add visual screenshot slides
screenshot_slides = [
    ('Landing Page & Onboarding', 'SpendSmart Screenshots/Hero Section/1.png'),
    ('Dashboard Overview', 'SpendSmart Screenshots/Dashboard/Overview.png'),
    ('AI Expense Categorisation', 'SpendSmart Screenshots/Dashboard/Transactions.png'),
    ('SpendSmart AI Assistant', 'SpendSmart Screenshots/Dashboard/SpendSmart AI.png'),
    ('Spending Analytics & Weekly Report', 'SpendSmart Screenshots/Dashboard/Analytics.png'),
]

for title, img_path in screenshot_slides:
    if os.path.exists(img_path):
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        bg = slide.background.fill
        bg.solid()
        bg.fore_color.rgb = BG

        tb = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.8))
        p = tb.text_frame.paragraphs[0]
        p.text = title.upper()
        p.font.size = Pt(28)
        p.font.bold = True
        p.font.color.rgb = WHITE

        slide.shapes.add_picture(img_path, Inches(0.8), Inches(1.3), width=Inches(11.7))

prs.save('docs/SpendSmart_Presentation.pptx')
print('14-slide PPTX generated successfully')
