from pathlib import Path
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "editable"
OUT.mkdir(parents=True, exist_ok=True)

NAVY = "1F3D5C"
INK = "101418"
MUTED = "4D5560"
HAIRLINE = "C4C9CD"
PALE = "EAF0F5"
PLACEHOLDER = "FFF2CC"
WHITE = "FFFFFF"

RFQ = "RFQ202627/39"
ISSUE_DATE = "20 August 2026"
CLOSING = "26 August 2026 at 12:00 PM"
SUBMISSION_EMAIL = "quotations@tikzn.co.za"
CONTACT_NAME = "Immanuel Nkosinathi Dhliso"
CONTACT_TITLE = "Technical Product Manager + Solutions Architect"
CONTACT_EMAIL = "nathi.dhliso@rulerev.com"
CONTACT_PHONE = "+27 61 450 9800"
WEBSITE = "https://rulerev.com"
LOCATION = "Midrand, Gauteng, South Africa"


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_border(cell, **kwargs):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    borders = tc_pr.first_child_found_in("w:tcBorders")
    if borders is None:
        borders = OxmlElement("w:tcBorders")
        tc_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        if edge in kwargs:
            tag = "w:" + edge
            element = borders.find(qn(tag))
            if element is None:
                element = OxmlElement(tag)
                borders.append(element)
            for key in ("val", "sz", "space", "color"):
                if key in kwargs[edge]:
                    element.set(qn("w:" + key), str(kwargs[edge][key]))


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_cell_margins(cell, top=90, start=110, bottom=90, end=110):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn("w:" + margin))
        if node is None:
            node = OxmlElement("w:" + margin)
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_repeat_header(doc):
    section = doc.sections[0]
    header = section.header
    p = header.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = p.add_run(f"RuleRev  |  {RFQ}")
    r.font.name = "Public Sans"
    r.font.size = Pt(8)
    r.font.color.rgb = RGBColor.from_string(MUTED)
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Confidential bid preparation document")
    r.font.name = "Public Sans"
    r.font.size = Pt(8)
    r.font.color.rgb = RGBColor.from_string(MUTED)


def apply_doc_defaults(doc, title):
    section = doc.sections[0]
    section.top_margin = Cm(1.9)
    section.bottom_margin = Cm(1.8)
    section.left_margin = Cm(2.0)
    section.right_margin = Cm(2.0)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Source Serif 4"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = RGBColor.from_string(INK)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.08

    for name, size, colour in (("Title", 24, INK), ("Heading 1", 16, NAVY), ("Heading 2", 12, NAVY), ("Heading 3", 10.5, INK)):
        style = styles[name]
        style.font.name = "Source Serif 4"
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = RGBColor.from_string(colour)
        style.paragraph_format.keep_with_next = True
        style.paragraph_format.space_before = Pt(12 if name != "Title" else 0)
        style.paragraph_format.space_after = Pt(5)

    for style_name in ("List Bullet", "List Number"):
        styles[style_name].font.name = "Source Serif 4"
        styles[style_name].font.size = Pt(10.5)

    props = doc.core_properties
    props.title = title
    props.subject = f"Submission documents for TIKZN {RFQ}"
    props.author = "RuleRev"
    props.keywords = "TIKZN, RFQ, Claude AI Pro, RuleRev"
    set_repeat_header(doc)


def add_wordmark(doc, descriptor):
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.autofit = False
    table.columns[0].width = Cm(9.5)
    table.columns[1].width = Cm(7.0)
    left, right = table.rows[0].cells
    set_cell_border(left, bottom={"val": "single", "sz": "16", "color": NAVY})
    set_cell_border(right, bottom={"val": "single", "sz": "16", "color": NAVY})
    p = left.paragraphs[0]
    p.paragraph_format.space_after = Pt(5)
    r = p.add_run("RULEREV")
    r.font.name = "Public Sans"
    r.font.size = Pt(17)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string(NAVY)
    p = right.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_after = Pt(5)
    r = p.add_run(descriptor)
    r.font.name = "Public Sans"
    r.font.size = Pt(9)
    r.font.color.rgb = RGBColor.from_string(MUTED)
    doc.add_paragraph()


def add_meta_table(doc, entries, widths=(4.5, 11.5)):
    table = doc.add_table(rows=0, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.autofit = False
    for label, value, pending in entries:
        cells = table.add_row().cells
        cells[0].width = Cm(widths[0])
        cells[1].width = Cm(widths[1])
        for c in cells:
            set_cell_margins(c)
            set_cell_border(c, bottom={"val": "single", "sz": "5", "color": HAIRLINE})
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = cells[0].paragraphs[0]
        r = p.add_run(label)
        r.font.name = "Public Sans"
        r.font.size = Pt(8.5)
        r.font.bold = True
        r.font.color.rgb = RGBColor.from_string(MUTED)
        p = cells[1].paragraphs[0]
        r = p.add_run(value)
        r.font.name = "Source Serif 4"
        r.font.size = Pt(10)
        if pending:
            set_cell_shading(cells[1], PLACEHOLDER)
            r.font.bold = True
    return table


def add_placeholder_paragraph(doc, text):
    p = doc.add_paragraph()
    r = p.add_run(f"COMPLETE BEFORE SUBMISSION: {text}")
    r.font.name = "Public Sans"
    r.font.size = Pt(9)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string(INK)
    r.font.highlight_color = 7
    return p


def add_notice(doc, heading, text):
    table = doc.add_table(rows=1, cols=1)
    cell = table.cell(0, 0)
    set_cell_margins(cell, 130, 160, 130, 160)
    set_cell_shading(cell, PALE)
    set_cell_border(cell, top={"val": "single", "sz": "12", "color": NAVY}, bottom={"val": "single", "sz": "6", "color": NAVY})
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run(heading)
    r.font.name = "Public Sans"
    r.font.size = Pt(9)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string(NAVY)
    p = cell.add_paragraph(text)
    p.paragraph_format.space_after = Pt(0)
    return table


def add_signoff(doc):
    doc.add_paragraph()
    table = doc.add_table(rows=4, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    labels = [
        ("Signature", "Date"),
        ("____________________________", "____________________________"),
        ("Name", "Capacity"),
        (CONTACT_NAME, "[COMPLETE BEFORE SUBMISSION: authorised capacity]"),
    ]
    for i, row_values in enumerate(labels):
        cells = table.rows[i].cells
        for j, value in enumerate(row_values):
            p = cells[j].paragraphs[0]
            r = p.add_run(value)
            r.font.name = "Public Sans" if i in (0, 2) else "Source Serif 4"
            r.font.size = Pt(8.5 if i in (0, 2) else 10)
            if i in (0, 2):
                r.font.bold = True
                r.font.color.rgb = RGBColor.from_string(MUTED)
            if "COMPLETE" in value:
                set_cell_shading(cells[j], PLACEHOLDER)


def add_table_header(row, labels):
    set_repeat_table_header(row)
    for cell, label in zip(row.cells, labels):
        set_cell_shading(cell, NAVY)
        set_cell_margins(cell)
        p = cell.paragraphs[0]
        r = p.add_run(label)
        r.font.name = "Public Sans"
        r.font.size = Pt(8.5)
        r.font.bold = True
        r.font.color.rgb = RGBColor.from_string(WHITE)
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def style_body_row(row, pending_cols=()):
    for index, cell in enumerate(row.cells):
        set_cell_margins(cell)
        set_cell_border(cell, bottom={"val": "single", "sz": "5", "color": HAIRLINE})
        if index in pending_cols:
            set_cell_shading(cell, PLACEHOLDER)
        for p in cell.paragraphs:
            for run in p.runs:
                run.font.name = "Source Serif 4"
                run.font.size = Pt(9)


def create_cover_letter():
    doc = Document()
    apply_doc_defaults(doc, f"Cover letter for {RFQ}")
    add_wordmark(doc, "Bid submission")
    doc.add_heading("Cover letter", 0)
    add_meta_table(doc, [
        ("Date", "25 August 2026", False),
        ("RFQ number", RFQ, False),
        ("Closing date and time", CLOSING, False),
        ("Submitted to", SUBMISSION_EMAIL, False),
        ("Legal bidder name", "[COMPLETE BEFORE SUBMISSION: exact CSD/CIPC name]", True),
        ("Trading name", "RuleRev", False),
    ])
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.add_run("To: Procurement Office\n").bold = True
    p.add_run("Trade & Investment KwaZulu-Natal")

    doc.add_heading("Request for the provision of Claude AI Pro version 12-month subscription", 1)
    doc.add_paragraph(
        f"We submit our quotation in response to {RFQ} for six named-user Claude AI Pro subscription licences for a continuous period of 12 months."
    )
    doc.add_paragraph(
        "Our offer covers licence activation after award, uninterrupted licensed access for the subscription term, and technical support for access issues, subscription queries, regular software updates, and access to new features included in the subscription."
    )
    doc.add_paragraph(
        "The attached quotation is for exactly six users and 12 months. The total price includes all applicable costs and reflects the bidder's confirmed VAT treatment. The offer remains open for acceptance for 90 days from the RFQ closing date."
    )
    doc.add_paragraph(
        "We confirm that the information in the submission is true and complete to the best of the authorised signatory's knowledge, subject to completion of the highlighted fields and execution of the original TIKZN forms before submission."
    )

    doc.add_heading("Submission contents", 1)
    items = [
        "Quotation and technical response on RuleRev letterhead",
        "Original RFQ cover page completed and signed",
        "Original SBD1 Parts A and B completed and signed",
        "Original SBD4 bidder's disclosure completed and signed",
        "Original POPIA consent form completed and signed",
        "Original SBD6.1 preference points claim form completed and signed",
        "Current Central Supplier Database registration report",
        "Tax Compliance Status evidence or the CSD information required by the RFQ",
        "Specific-goals evidence, only for claims actually made",
        "Authority to sign and any supporting mandatory information",
    ]
    for item in items:
        doc.add_paragraph(item, style="List Bullet")

    doc.add_paragraph("Yours faithfully,")
    add_signoff(doc)
    add_meta_table(doc, [
        ("Contact", CONTACT_NAME, False),
        ("Public title", CONTACT_TITLE, False),
        ("Telephone", CONTACT_PHONE, False),
        ("Email", CONTACT_EMAIL, False),
        ("Website", WEBSITE, False),
        ("Public location", LOCATION, False),
    ])
    doc.save(OUT / "01_Cover_Letter.docx")


def create_quotation():
    doc = Document()
    apply_doc_defaults(doc, f"Quotation and technical response for {RFQ}")
    add_wordmark(doc, "Quotation and technical response")
    doc.add_heading("Quotation", 0)
    add_notice(
        doc,
        "Pricing must be completed",
        "Do not submit this document until the unit price, totals, VAT status, legal bidder name, address, CSD number, quotation number, authorised capacity, signature, and date have been completed and checked.",
    )
    doc.add_paragraph()
    add_meta_table(doc, [
        ("Quotation number", "[COMPLETE BEFORE SUBMISSION]", True),
        ("Quotation date", "25 August 2026", False),
        ("RFQ number", RFQ, False),
        ("Validity", "90 days from 26 August 2026", False),
        ("Customer", "Trade & Investment KwaZulu-Natal", False),
        ("Submission email", SUBMISSION_EMAIL, False),
    ])

    doc.add_heading("Supplier details", 1)
    add_meta_table(doc, [
        ("Legal bidder name", "[COMPLETE: exact name on CSD/CIPC record]", True),
        ("Trading name", "RuleRev", False),
        ("Registration number", "[COMPLETE: CIPC or applicable registration number]", True),
        ("CSD supplier number", "[COMPLETE: MAAA number]", True),
        ("VAT status", "[COMPLETE: VAT registered / not VAT registered]", True),
        ("VAT number", "[COMPLETE if registered; otherwise state Not applicable]", True),
        ("Physical address", "[COMPLETE: full physical address]", True),
        ("Postal address", "[COMPLETE: full postal address]", True),
        ("Contact person", CONTACT_NAME, False),
        ("Telephone", CONTACT_PHONE, False),
        ("Email", CONTACT_EMAIL, False),
        ("Website", WEBSITE, False),
    ])

    doc.add_heading("Price schedule", 1)
    table = doc.add_table(rows=1, cols=6)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.autofit = True
    add_table_header(table.rows[0], ["Item", "Description", "Quantity", "Term", "Unit price excl. VAT", "Line total excl. VAT"])
    cells = table.add_row().cells
    values = [
        "1",
        "Claude AI Pro named-user subscription licence, including activation and support described below",
        "6 users",
        "12 months",
        "R [COMPLETE]",
        "R [COMPLETE]",
    ]
    for cell, value in zip(cells, values):
        cell.text = value
    style_body_row(table.rows[1], pending_cols=(4, 5))

    totals = doc.add_table(rows=4, cols=2)
    totals.alignment = WD_TABLE_ALIGNMENT.RIGHT
    totals_data = [
        ("Subtotal excluding VAT", "R [COMPLETE]"),
        ("VAT at [COMPLETE: rate/status]", "R [COMPLETE]"),
        ("Other applicable costs", "R [COMPLETE, or R0.00]"),
        ("Total price including all applicable costs", "R [COMPLETE]"),
    ]
    for i, (label, value) in enumerate(totals_data):
        cells = totals.rows[i].cells
        cells[0].text = label
        cells[1].text = value
        set_cell_shading(cells[1], PLACEHOLDER)
        for c in cells:
            set_cell_margins(c)
            set_cell_border(c, bottom={"val": "single", "sz": "8" if i == 3 else "5", "color": NAVY if i == 3 else HAIRLINE})
        for run in cells[0].paragraphs[0].runs:
            run.font.name = "Public Sans"
            run.font.size = Pt(9)
            run.font.bold = i == 3
        for run in cells[1].paragraphs[0].runs:
            run.font.name = "Source Serif 4"
            run.font.size = Pt(10)
            run.font.bold = True

    doc.add_paragraph()
    add_notice(
        doc,
        "VAT treatment",
        "If the bidder is not VAT registered, do not add VAT. State the status clearly and ensure the total remains inclusive of every cost the bidder will charge. If VAT registered, calculate VAT using the legally applicable rate and show the VAT number.",
    )

    doc.add_page_break()
    doc.add_heading("Technical response", 0)
    doc.add_paragraph(
        "The response below addresses the detailed specification for the supply of six legitimate Claude AI Pro subscriptions for organisational use."
    )
    matrix = doc.add_table(rows=1, cols=3)
    matrix.alignment = WD_TABLE_ALIGNMENT.LEFT
    add_table_header(matrix.rows[0], ["RFQ requirement", "RuleRev response", "Evidence or delivery record"])
    responses = [
        (
            "Six named users",
            "Comply. Six named-user subscription licences will be provisioned for user details supplied by TIKZN after award.",
            "Activation register listing the six designated accounts.",
        ),
        (
            "Continuous 12-month access",
            "Comply. Each licence will cover one continuous 12-month subscription period from the agreed activation date.",
            "Subscription confirmation and start/end-date schedule.",
        ),
        (
            "Activation after award",
            "Comply. Provisioning will begin after written award and receipt of the authorised user information required for activation.",
            "Provisioning confirmation sent to the authorised TIKZN contact.",
        ),
        (
            "Legitimate licences suitable for organisational use",
            "Comply, subject to the provider's current product terms. Licences will be procured through a legitimate supplier channel and assigned to the named users.",
            "Supplier invoices or subscription records retained for audit, subject to confidentiality.",
        ),
        (
            "Support for access issues",
            "Comply. RuleRev will receive and coordinate access support requests throughout the subscription term.",
            f"Support contact: {CONTACT_EMAIL} and {CONTACT_PHONE}.",
        ),
        (
            "Subscription-related queries",
            "Comply. RuleRev will assist the authorised TIKZN contact with subscription-status and account queries during the term.",
            "Query and resolution record.",
        ),
        (
            "Regular software updates and new features",
            "Comply. Named users will receive updates and features made available by the product provider under the purchased subscription during the term.",
            "Provider release information where relevant.",
        ),
        (
            "Price inclusive of all applicable costs and VAT",
            "Comply when the highlighted price schedule and VAT treatment above have been completed and verified.",
            "Signed quotation and final invoice schedule.",
        ),
    ]
    for requirement, response, evidence in responses:
        cells = matrix.add_row().cells
        for cell, value in zip(cells, (requirement, response, evidence)):
            cell.text = value
        style_body_row(matrix.rows[-1])

    doc.add_heading("Delivery and support approach", 1)
    steps = [
        "Confirm the written award, purchase order or contract instruction and the authorised TIKZN contact.",
        "Receive the six named-user email addresses through an agreed secure channel.",
        "Provision or coordinate activation of all six subscriptions and record the activation date.",
        "Confirm successful access with the authorised contact and resolve initial access issues.",
        "Provide subscription and access support for the full 12-month term.",
        "Notify the authorised contact of any account action required to maintain continuity.",
        "Provide a subscription schedule showing the agreed start and end dates.",
    ]
    for step in steps:
        doc.add_paragraph(step, style="List Number")

    doc.add_heading("Commercial assumptions requiring confirmation", 1)
    assumptions = [
        "TIKZN will provide the six authorised named-user email addresses after award.",
        "The quotation currency is South African rand.",
        "The final price will not be submitted until supplier pricing, exchange-rate exposure, payment costs, support costs, margin, and VAT treatment have been checked.",
        "Any provider-specific usage limits and acceptable-use terms applicable to the Claude AI Pro product will apply to the named users.",
        "No quantity, term, or service substitution is offered: the quotation is for six users for 12 months.",
    ]
    for item in assumptions:
        doc.add_paragraph(item, style="List Bullet")

    doc.add_heading("Acceptance and authorisation", 1)
    doc.add_paragraph(
        "The authorised signatory confirms that the final completed prices are accurate, include all applicable costs, and may be held open for acceptance for 90 days from the RFQ closing date."
    )
    add_signoff(doc)
    doc.save(OUT / "02_Quotation_and_Technical_Response.docx")


def create_completion_worksheet():
    doc = Document()
    apply_doc_defaults(doc, f"Official forms completion worksheet for {RFQ}")
    add_wordmark(doc, "Internal completion worksheet")
    doc.add_heading("Official forms completion worksheet", 0)
    add_notice(
        doc,
        "Do not submit this worksheet as a replacement for the RFQ forms",
        "SBD1 Part B states that all bids must be submitted on the official forms provided and not retyped. Complete and sign the original pages supplied by TIKZN. This worksheet is an internal accuracy guide only.",
    )
    doc.add_paragraph()
    add_meta_table(doc, [
        ("RFQ number", RFQ, False),
        ("Closing date and time", CLOSING, False),
        ("Submission email", SUBMISSION_EMAIL, False),
    ])

    doc.add_heading("1. Master bidder information", 1)
    add_meta_table(doc, [
        ("Legal name of bidder", "[COMPLETE: match CSD/CIPC exactly]", True),
        ("Trading name", "RuleRev", False),
        ("Company registration number", "[COMPLETE]", True),
        ("Type of entity", "[COMPLETE: choose the exact SBD6.1 option]", True),
        ("CSD supplier number", "[COMPLETE: MAAA number]", True),
        ("SARS TCS PIN", "[COMPLETE or confirm CSD route]", True),
        ("VAT registration status", "[COMPLETE]", True),
        ("VAT registration number", "[COMPLETE if applicable]", True),
        ("Postal address", "[COMPLETE]", True),
        ("Street address", "[COMPLETE]", True),
        ("Telephone", CONTACT_PHONE, False),
        ("Email", CONTACT_EMAIL, False),
        ("Authorised signatory", CONTACT_NAME, False),
        ("Capacity/position for signature", "[COMPLETE and attach proof of authority if required]", True),
    ])

    sections = [
        (
            "2. RFQ cover page",
            [
                "Supplier name: use the exact legal bidder name, not only the RuleRev trading name.",
                "Postal address: use the full address matching supplier records.",
                "MAAA number: copy from the current CSD report.",
                f"Telephone and cell: confirm whether {CONTACT_PHONE} is used for both fields.",
                "Fax: state Not applicable if none, unless TIKZN requires a number.",
                f"Email: confirm {CONTACT_EMAIL} is the monitored submission contact.",
                "Signature of bidder: sign only in an authorised capacity.",
            ],
        ),
        (
            "3. SBD1 Part A: invitation to bid",
            [
                "Name of bidder, postal address, street address, telephone, cellphone, fax, email and VAT number.",
                "Tax Compliance Status: enter either the SARS TCS PIN or CSD MAAA number as the form permits. The RFQ separately requires CSD proof.",
                "Accredited South African representative: answer Yes or No truthfully and enclose proof only if Yes.",
                "Foreign-based supplier: answer Yes or No. If Yes, complete every foreign-supplier questionnaire item.",
            ],
        ),
        (
            "4. SBD1 Part B: terms and conditions",
            [
                "Read the tax-compliance and state-employee restrictions before signing.",
                "Signature of bidder: authorised signatory.",
                "Capacity: state the legal authority under which the bid is signed.",
                "Date: use the actual signature date.",
                "If signing for a company or another juristic person, attach proof of authority such as a company resolution where applicable.",
            ],
        ),
        (
            "5. SBD4: bidder's disclosure",
            [
                "Question 2.1: answer Yes or No regarding controlling interests employed by the state. If Yes, list every required person and state institution.",
                "Question 2.2: answer Yes or No regarding a relationship with a person employed by TIKZN. If Yes, provide particulars.",
                "Question 2.3: answer Yes or No regarding a controlling interest in another bidder for this contract. If Yes, provide particulars.",
                "Declaration: insert the signatory's full name, then complete signature, date, position and exact legal bidder name.",
                "Do not guess. Check directors, trustees, shareholders, members, partners and other controlling persons before answering.",
            ],
        ),
        (
            "6. POPIA consent form",
            [
                "Full name and surname of the individual giving consent.",
                "South African ID number, or date of birth and passport number where the form permits.",
                "Full residential or business address, as appropriate.",
                "Review each listed processing purpose. The form already indicates several Yes selections; confirm the unmarked rows and do not alter the form carelessly.",
                "Complete place, day, month, year and signature.",
                "The signature label says Signature of Employee although the form concerns a data subject. Use the original form as issued and query TIKZN if clarification is required.",
            ],
        ),
        (
            "7. SBD6.1: preference points claim",
            [
                "The tender uses the 80/20 system: 80 points for price and 20 points for specific goals.",
                "Complete the points claimed column. Claim 10 points for women ownership only if women own more than 51% and all required evidence is supplied; otherwise claim 0.",
                "Claim 10 points for youth ownership only if youth own more than 51% under the applicable definition and all required evidence is supplied; otherwise claim 0.",
                "Enter the exact legal company/firm name and registration number.",
                "Tick one entity type only.",
                "Complete signature, surname and name, date, and address on the final page.",
                "False or unsupported preference claims can lead to disqualification and other remedies. Do not infer ownership from the website or from a one-person operating model.",
            ],
        ),
        (
            "8. Specific-goals proof",
            [
                "For each claim made, attach South African ID copy or copies for the relevant owner/director, a current CSD registration report, and a valid B-BBEE certificate or sworn affidavit as specified in the RFQ.",
                "Check that ownership percentages and demographic status agree across CSD and the B-BBEE evidence.",
                "If no goal is claimed, enter 0 in SBD6.1 rather than leaving the claim ambiguous.",
            ],
        ),
    ]
    for heading, items in sections:
        doc.add_heading(heading, 1)
        for item in items:
            doc.add_paragraph(item, style="List Bullet")

    doc.add_heading("9. Final consistency check", 1)
    checks = [
        "Legal bidder name is identical on the quotation, RFQ cover page, SBD1, SBD4, SBD6.1, CSD report and supporting records.",
        "Registration number, MAAA number, VAT number and addresses have been copied exactly.",
        "The same authorised capacity is used on all signature blocks.",
        "All declarations are answered. Blank declaration questions are resolved before signing.",
        "Every required signature and date is present on the original pages.",
        "The quote is for exactly six users and 12 months, with a total inclusive of all applicable costs.",
    ]
    for item in checks:
        doc.add_paragraph(item, style="List Bullet")
    doc.save(OUT / "03_Official_Forms_Completion_Worksheet.docx")


def create_checklist():
    doc = Document()
    apply_doc_defaults(doc, f"Submission checklist for {RFQ}")
    add_wordmark(doc, "Submission control")
    doc.add_heading("Submission checklist", 0)
    add_notice(
        doc,
        "Deadline",
        f"Email the complete bid to {SUBMISSION_EMAIL} before {CLOSING}. Put {RFQ} in the subject line. Late or incomplete submissions may be invalidated. Send early enough to resolve attachment-size or delivery failures.",
    )
    doc.add_paragraph()
    add_meta_table(doc, [
        ("Bidder", "[COMPLETE: legal entity name]", True),
        ("Prepared by", CONTACT_NAME, False),
        ("Final reviewer", "[COMPLETE]", True),
        ("Planned send time", "[COMPLETE: before 26 August 2026 at 12:00 PM]", True),
    ])

    groups = [
        (
            "A. Complete before printing or signing",
            [
                "Legal entity name and entity type confirmed against CSD/CIPC",
                "Full postal and street addresses confirmed",
                "CSD MAAA number copied from a current report",
                "VAT registration status and VAT number confirmed",
                "Quotation number assigned",
                "Six-user, 12-month supplier cost confirmed",
                "Support, payment, foreign-exchange and other costs included",
                "Subtotal, VAT and total independently recalculated",
                "Authorised signatory and signing capacity confirmed",
                "Women-ownership points decision made from documentary evidence",
                "Youth-ownership points decision made from documentary evidence",
            ],
        ),
        (
            "B. Documents to complete and sign",
            [
                "Quotation on company letterhead",
                "Technical response",
                "Original RFQ cover page",
                "Original SBD1 Part A",
                "Original SBD1 Part B signature block",
                "Original SBD4, with every disclosure question answered",
                "Original POPIA consent form",
                "Original SBD6.1, including claimed points and final signature page",
            ],
        ),
        (
            "C. Documents to gather",
            [
                "Current full CSD supplier registration report showing the MAAA number",
                "Tax Compliance Status evidence or valid TCS PIN details, checked against CSD",
                "CIPC registration certificate or equivalent entity registration evidence",
                "Proof that the signatory may bind the bidder, if signing for a juristic person",
                "Valid B-BBEE certificate or sworn affidavit",
                "South African ID copies required to support any women-ownership claim",
                "South African ID copies required to support any youth-ownership claim",
                "Supplier, reseller or partner evidence supporting legitimate Claude subscriptions",
                "Any current product quotation or cost evidence used to approve the final price",
            ],
        ),
        (
            "D. Final document checks",
            [
                "All legal names, numbers, addresses and ownership percentages agree across documents",
                "All Yes/No questions have one clear answer",
                "Every required signature, date, place and capacity is present",
                "No highlighted COMPLETE BEFORE SUBMISSION fields remain",
                "No unsupported preference points are claimed",
                "Quotation states exactly six named users and a continuous 12-month term",
                "Quotation total includes all applicable costs and correct VAT treatment",
                "Offer validity states 90 days from closing",
                "Scans are upright, complete, readable and in page order",
                "Files open successfully after conversion to PDF",
            ],
        ),
        (
            "E. Email checks",
            [
                f"Recipient is exactly {SUBMISSION_EMAIL}",
                f"Subject includes {RFQ}",
                "Legal bidder name appears in the subject and body",
                "Every attachment listed in the attachment index is attached",
                "Attachment size is accepted by the mail system",
                "Email is sent before the deadline, not at the deadline",
                "Sent email and delivery confirmation are retained",
            ],
        ),
    ]

    for heading, items in groups:
        doc.add_heading(heading, 1)
        table = doc.add_table(rows=1, cols=3)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        add_table_header(table.rows[0], ["Done", "Check", "Reviewer note"])
        for item in items:
            cells = table.add_row().cells
            cells[0].text = "☐"
            cells[1].text = item
            cells[2].text = ""
            style_body_row(table.rows[-1])

    doc.add_heading("Recommended attachment order", 1)
    order = [
        "01 Cover letter",
        "02 Quotation and technical response",
        "03 Completed original RFQ cover page",
        "04 Completed and signed SBD1",
        "05 Completed and signed SBD4",
        "06 Completed and signed POPIA consent",
        "07 Completed and signed SBD6.1",
        "08 Current CSD report and tax-compliance evidence",
        "09 Registration and signatory-authority evidence",
        "10 B-BBEE and specific-goals evidence, where claimed",
        "11 Supplier or partner legitimacy evidence",
    ]
    for item in order:
        doc.add_paragraph(item, style="List Number")

    doc.add_heading("Submission record", 1)
    add_meta_table(doc, [
        ("Date and time sent", "[COMPLETE]", True),
        ("Sent by", "[COMPLETE]", True),
        ("Email account used", "[COMPLETE]", True),
        ("Delivery confirmation", "[COMPLETE: received / pending / failed]", True),
        ("Final file location", "[COMPLETE]", True),
    ])
    doc.save(OUT / "04_Submission_Checklist.docx")


def create_email_files():
    email_text = f"""TO: {SUBMISSION_EMAIL}
SUBJECT: {RFQ} | Claude AI Pro 12-month subscription | [COMPLETE: LEGAL BIDDER NAME]

Dear Procurement Office,

Please find attached the quotation and supporting bid documents for {RFQ}, request for the provision of six Claude AI Pro named-user subscriptions for a continuous 12-month period.

Bidder: [COMPLETE: EXACT LEGAL BIDDER NAME]
Trading name: RuleRev
CSD supplier number: [COMPLETE: MAAA NUMBER]
Contact person: {CONTACT_NAME}
Telephone: {CONTACT_PHONE}
Email: {CONTACT_EMAIL}

Attachments:
1. Cover letter
2. Quotation and technical response
3. Completed original RFQ cover page
4. Completed and signed SBD1
5. Completed and signed SBD4
6. Completed and signed POPIA consent form
7. Completed and signed SBD6.1
8. Current CSD report and tax-compliance evidence
9. Registration and signatory-authority evidence
10. B-BBEE and specific-goals evidence, where claimed
11. Supplier or partner legitimacy evidence

Please acknowledge receipt.

Yours faithfully,

{CONTACT_NAME}
[COMPLETE: AUTHORISED CAPACITY]
[COMPLETE: LEGAL BIDDER NAME]
Trading as RuleRev
{CONTACT_PHONE}
{CONTACT_EMAIL}
{WEBSITE}
"""
    (OUT / "05_Submission_Email.txt").write_text(email_text, encoding="utf-8")

    readme = f"""RFQ SUBMISSION PACK: {RFQ}

STATUS
This is an editable preparation pack, not a completed or ready-to-send bid. Yellow fields and text marked COMPLETE BEFORE SUBMISSION require verified information.

CRITICAL DEADLINE
Submit by email to {SUBMISSION_EMAIL} before {CLOSING}.
The subject line must include {RFQ}.

WHAT THIS FOLDER CONTAINS
01_Cover_Letter.docx
02_Quotation_and_Technical_Response.docx
03_Official_Forms_Completion_Worksheet.docx
04_Submission_Checklist.docx
05_Submission_Email.txt

IMPORTANT
1. Complete and sign TIKZN's original RFQ, SBD1, SBD4, POPIA and SBD6.1 pages. SBD1 says official forms must not be retyped.
2. Do not submit the completion worksheet instead of those original forms.
3. Confirm prices and VAT treatment before signing.
4. Do not claim women or youth ownership points without all required evidence.
5. Convert final signed documents to readable PDF files and reopen each PDF before emailing.

VERIFIED PUBLIC DETAILS USED
Trading name: RuleRev
Contact: {CONTACT_NAME}
Public title: {CONTACT_TITLE}
Telephone: {CONTACT_PHONE}
Email: {CONTACT_EMAIL}
Website: {WEBSITE}
Public location: {LOCATION}

NOT VERIFIED AND LEFT BLANK
Legal bidder name, registration number, entity type, full addresses, CSD MAAA number, VAT status and number, TCS PIN, B-BBEE status, ownership percentages, authorised signing capacity, and all prices.
"""
    (OUT / "README-FIRST.txt").write_text(readme, encoding="utf-8")


def main():
    create_cover_letter()
    create_quotation()
    create_completion_worksheet()
    create_checklist()
    create_email_files()
    print(f"Created RFQ pack in {OUT}")


if __name__ == "__main__":
    main()
