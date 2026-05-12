import os
import io
from typing import Optional
from datetime import datetime


class ExportService:
    @staticmethod
    def export_report_pdf(title: str, content: str, output_path: str) -> str:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib.colors import HexColor
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
        from reportlab.lib.enums import TA_CENTER, TA_LEFT
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont

        font_name = "Helvetica"
        for fp in [
            "C:/Windows/Fonts/msyh.ttc",
            "C:/Windows/Fonts/simsun.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
        ]:
            if os.path.exists(fp):
                try:
                    pdfmetrics.registerFont(TTFont("CJK", fp))
                    font_name = "CJK"
                    break
                except Exception:
                    continue

        doc = SimpleDocTemplate(output_path, pagesize=A4,
                                leftMargin=2*cm, rightMargin=2*cm,
                                topMargin=2*cm, bottomMargin=2*cm)

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "CustomTitle", parent=styles["Title"],
            fontName=font_name, fontSize=20, spaceAfter=20,
            textColor=HexColor("#1a1a2e"), alignment=TA_CENTER,
        )
        heading_style = ParagraphStyle(
            "CustomHeading", parent=styles["Heading2"],
            fontName=font_name, fontSize=14, spaceBefore=16, spaceAfter=8,
            textColor=HexColor("#16213e"),
        )
        body_style = ParagraphStyle(
            "CustomBody", parent=styles["Normal"],
            fontName=font_name, fontSize=11, leading=18,
            spaceAfter=8, textColor=HexColor("#333333"),
        )

        story = []
        story.append(Paragraph(title, title_style))
        story.append(Spacer(1, 8))
        story.append(HRFlowable(width="100%", color=HexColor("#e0e0e0")))
        story.append(Spacer(1, 8))
        date_str = datetime.now().strftime("%Y-%m-%d %H:%M")
        story.append(Paragraph(f"Generated: {date_str}", ParagraphStyle(
            "Date", parent=body_style, fontSize=9, textColor=HexColor("#999999"),
        )))
        story.append(Spacer(1, 16))

        for line in content.split("\n"):
            line = line.strip()
            if not line:
                story.append(Spacer(1, 6))
                continue
            if line.startswith("# "):
                story.append(Paragraph(line[2:], title_style))
            elif line.startswith("## "):
                story.append(Paragraph(line[3:], heading_style))
            elif line.startswith("### "):
                story.append(Paragraph(line[4:], heading_style))
            elif line.startswith("- "):
                story.append(Paragraph(f"  \u2022  {line[2:]}", body_style))
            elif line.startswith("> "):
                story.append(Paragraph(f"<i>{line[2:]}</i>", body_style))
            else:
                story.append(Paragraph(line, body_style))

        doc.build(story)
        return output_path

    @staticmethod
    def export_report_word(title: str, content: str, output_path: str) -> str:
        from docx import Document
        from docx.shared import Inches, Pt, Cm, RGBColor
        from docx.enum.text import WD_ALIGN_PARAGRAPH

        doc = Document()

        section = doc.sections[0]
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.5)
        section.right_margin = Cm(2.5)

        p = doc.add_heading(title, level=0)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER

        date_p = doc.add_paragraph()
        date_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = date_p.add_run(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
        run.font.size = Pt(9)
        run.font.color.rgb = RGBColor(128, 128, 128)

        doc.add_paragraph()

        for line in content.split("\n"):
            line = line.strip()
            if not line:
                doc.add_paragraph()
                continue
            if line.startswith("# "):
                doc.add_heading(line[2:], level=1)
            elif line.startswith("## "):
                doc.add_heading(line[3:], level=2)
            elif line.startswith("### "):
                doc.add_heading(line[4:], level=3)
            elif line.startswith("- "):
                doc.add_paragraph(line[2:], style="List Bullet")
            elif line.startswith("> "):
                p = doc.add_paragraph()
                run = p.add_run(line[2:])
                run.italic = True
                run.font.color.rgb = RGBColor(100, 100, 100)
            else:
                doc.add_paragraph(line)

        doc.save(output_path)
        return output_path

    @staticmethod
    def export_data_csv(df, output_path: str) -> str:
        df.to_csv(output_path, index=False, encoding="utf-8-sig")
        return output_path

    @staticmethod
    def export_data_excel(df, output_path: str) -> str:
        df.to_excel(output_path, index=False, engine="openpyxl")
        return output_path
