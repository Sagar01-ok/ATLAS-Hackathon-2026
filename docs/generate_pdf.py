from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
import os

doc = SimpleDocTemplate(
    'docs/PROBLEM_STATEMENT_AND_SOLUTION.pdf',
    pagesize=letter,
    rightMargin=45,
    leftMargin=45,
    topMargin=45,
    bottomMargin=45,
)

styles = getSampleStyleSheet()
title_style = ParagraphStyle(
    'TitleStyle',
    parent=styles['Heading1'],
    fontSize=22,
    textColor=colors.HexColor('#2563FF'),
    spaceAfter=6,
)
subtitle_style = ParagraphStyle(
    'SubtitleStyle',
    parent=styles['Normal'],
    fontSize=11,
    textColor=colors.HexColor('#52525B'),
    spaceAfter=16,
)
h2_style = ParagraphStyle(
    'H2Style',
    parent=styles['Heading2'],
    fontSize=14,
    textColor=colors.HexColor('#080808'),
    spaceBefore=12,
    spaceAfter=6,
)
body_style = ParagraphStyle(
    'BodyStyle',
    parent=styles['Normal'],
    fontSize=10.5,
    leading=15,
    textColor=colors.HexColor('#18181B'),
    spaceAfter=6,
)

story = [
    Paragraph('SPENDSMART — Make Every Rupee Count', title_style),
    Paragraph(
        '<b>ATLAS Hackathon 2026: Prompt to Product | EC1 – Economics: Student Budget Coach</b><br/>'

        'Live Prototype: https://spendsmart-zwd9.onrender.com<br/>'
        'GitHub: https://github.com/Sagar01-ok/ATLAS-Hackathon-2026',
        subtitle_style,
    ),
    Paragraph('1. Official Problem Statement (EC1)', h2_style),
    Paragraph(
        'Students overspend on small, recurring expenses and often lack savings habits. '
        'The expected solution is an application or chatbot that categorises expenses, '
        'helps users set savings goals, and sends weekly reminders.',
        body_style,
    ),
    Paragraph('2. Why Students Need a Budget Coach', h2_style),
    Paragraph(
        'Most personal finance apps are built for salaried adults or require sensitive bank logins. '
        'School and college students need a lightweight, privacy-first tool that turns daily '
        'expense awareness into sustainable financial habits.',
        body_style,
    ),
    Paragraph('3. The SpendSmart Solution', h2_style),
    Paragraph(
        '• <b>AI Expense Categorisation:</b> Uses Google Gemini (<i>gemini-3.5-flash-lite</i>) via '
        'the official @google/genai SDK to categorise plain-language expenses into 10 student-relevant '
        'categories with confidence levels, explanations, and a transparent rule-based fallback.<br/>'
        '• <b>SpendSmart AI Assistant:</b> Context-aware financial coach grounded in the authenticated '
        'user’s actual database records—never inventing transactions.<br/>'
        '• <b>Smart Monthly Budgets:</b> Total and category-level limits with threshold alerts and '
        'automatic fallback to the user’s onboarding monthly allowance.<br/>'
        '• <b>Savings Goals:</b> Visual progress tracking, contribution/withdrawal logs, and '
        'suggested weekly contribution targets.<br/>'
        '• <b>Weekly Reports &amp; Analytics:</b> 7-day spending summaries, week-over-week comparisons, '
        'and interactive Recharts visualisations.<br/>'
        '• <b>Privacy &amp; Security:</b> Zero bank credentials, zero Gmail scanning, 6-digit Email OTP '
        'verification (Brevo HTTP API, 3-attempt limit), Google OAuth (identity only), and httpOnly JWT cookies.',
        body_style,
    ),
    Paragraph('4. Expected Social Impact &amp; Future Roadmap', h2_style),
    Paragraph(
        'SpendSmart empowers students across India and globally (8 currencies via Frankfurter/ECB) '
        'to build lifelong financial discipline. Future plans include hostel/group expense splitting, '
        'campus financial literacy modules, and offline-first PWA support.',
        body_style,
    ),
    Paragraph('5. Application Screenshots', h2_style),
]

screenshots = [
    ('Landing Page', 'SpendSmart Screenshots/Hero Section/1.png'),
    ('Dashboard Overview', 'SpendSmart Screenshots/Dashboard/Overview.png'),
    ('Transactions & AI Categorisation', 'SpendSmart Screenshots/Dashboard/Transactions.png'),
    ('SpendSmart AI Assistant', 'SpendSmart Screenshots/Dashboard/SpendSmart AI.png'),
    ('Analytics & Weekly Report', 'SpendSmart Screenshots/Dashboard/Analytics.png'),
]

for label, rel_path in screenshots:
    if os.path.exists(rel_path):
        story.append(Paragraph(f'<b>{label}</b>', body_style))
        story.append(Image(rel_path, width=480, height=270, kind='proportional'))
        story.append(Spacer(1, 10))

doc.build(story)
print('PDF generated successfully')
