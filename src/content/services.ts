export type Service = {
  slug:
    | 'compliance-workflow-automation'
    | 'sharepoint-document-management'
    | 'power-platform-apps-and-flows'
    | 'process-digitisation'
    | 'ai-workflow-pilots';
  name: string;
  /** One line for the home page service list. */
  oneLine: string;
  /** Opening paragraph on the Services page: the problem, in the reader's terms. */
  intro: string;
  /** "What we cover" items. A label, when present, is set in bold before the text. */
  covered: { label?: string; text: string }[];
  suitedTo: string;
};

export const SERVICES: Service[] = [
  {
    slug: 'compliance-workflow-automation',
    name: 'Compliance workflow automation',
    oneLine:
      'Employment equity reporting, POPIA records, approvals and audit trails that are captured as people work.',
    intro:
      'When compliance depends on someone remembering to update a spreadsheet, it fails at audit time. We build workflows that capture the record as the work happens.',
    covered: [
      {
        label: 'Employment equity reporting',
        text: 'collecting and checking workforce data through the year so EEA2 and EEA4 submissions are not a scramble',
      },
      {
        label: 'POPIA records',
        text: 'processing registers, consent records, access requests and incident logs in one controlled place',
      },
      { label: 'Approvals', text: 'defined steps, named approvers and reminders instead of email chains' },
      { label: 'Audit trails', text: 'who did what and when, recorded automatically' },
    ],
    suitedTo: 'HR, finance and compliance teams preparing for audits or regulatory submissions.',
  },
  {
    slug: 'sharepoint-document-management',
    name: 'SharePoint document management',
    oneLine:
      'A clear structure, the right permissions, version control and retention rules your auditors can follow.',
    intro:
      'Shared drives and email attachments make it hard to know which version is current, who can see it, and when it should be destroyed. We set up SharePoint so those questions have clear answers.',
    covered: [
      { text: 'Site and library structure that matches how your organisation works' },
      { text: 'Permissions based on roles, so sensitive documents stay with the people who need them' },
      { text: 'Version control and check-in rules' },
      { text: 'Retention and disposal rules aligned to your POPIA and record-keeping obligations' },
      { text: 'Migration from file shares or older SharePoint sites' },
    ],
    suitedTo: 'Organisations whose documents are spread across drives, inboxes and personal folders.',
  },
  {
    slug: 'power-platform-apps-and-flows',
    name: 'Power Platform apps and flows',
    oneLine: 'Power Apps, Power Automate and Power BI to replace spreadsheets and manual handovers.',
    intro:
      'Many critical processes run on a spreadsheet one person maintains. We replace them with tools your team can rely on.',
    covered: [
      { label: 'Power Apps', text: 'simple apps for capturing and updating information, on desktop or mobile' },
      { label: 'Power Automate', text: 'flows that move work between people and systems without manual handovers' },
      { label: 'Power BI', text: 'reports that draw on live data instead of monthly exports' },
    ],
    suitedTo:
      'Operations and finance teams who rebuild the same spreadsheet or chase the same updates every week.',
  },
  {
    slug: 'process-digitisation',
    name: 'Process digitisation',
    oneLine: 'Forms, approvals and registers moved off paper and email into a workflow you can track.',
    intro:
      'Paper forms and email approvals are slow, easy to lose and hard to report on. We move them into structured digital workflows.',
    covered: [
      { text: 'Digital forms that check information as it is entered' },
      { text: 'Approval routes with clear owners and escalation' },
      { text: 'Registers (assets, incidents, leave, contracts and similar) kept in one searchable place' },
      { text: 'Status tracking, so you can see where every request stands' },
    ],
    suitedTo: 'Any team still printing, signing and scanning, or approving by “reply all”.',
  },
  {
    slug: 'ai-workflow-pilots',
    name: 'AI workflow pilots',
    oneLine: 'Copilot and AI agents introduced carefully, on top of processes that already work.',
    intro:
      'AI works best on processes that are already clear and well governed. Once a workflow is running reliably, we can test where Microsoft Copilot or an AI agent would save further time.',
    covered: [
      { text: 'Identifying one contained use case with a clear measure of success' },
      { text: 'A controlled pilot with a small group of users' },
      { text: 'Data-handling rules so personal information is protected under POPIA' },
      { text: 'A plain recommendation on whether to extend, adjust or stop' },
    ],
    suitedTo:
      'Organisations that have their core processes in order and want to test AI without risking them.',
  },
];
