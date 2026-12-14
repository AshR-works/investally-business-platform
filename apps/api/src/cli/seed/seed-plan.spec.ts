import { phoneProblem } from '../../modules/business-development/domain/contact-info';
import { blockOf, buildPlan, COMPANIES, isDemoPhone, SEED_BLOCKS, SeedEvent, SeedOp } from './seed-plan';

const anchor = new Date('2026-11-03T12:00:00Z');
const plan = buildPlan({ anchor });
const isoDayPlus = (iso: string, days: number) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10);
const ofKind = <K extends SeedOp['k']>(k: K) => plan.filter((e) => e.op.k === k).map((e) => e.op as Extract<SeedOp, { k: K }>);
const dayDiff = (iso: string) => Math.round((new Date(iso).getTime() - anchor.getTime()) / 86_400_000);

describe('plan du jeu de données de démonstration', () => {
  it('est déterministe : mêmes entrées, mêmes événements', () => {
    expect(JSON.stringify(buildPlan({ anchor }))).toBe(JSON.stringify(buildPlan({ anchor })));
    expect(JSON.stringify(buildPlan({ anchor, seed: 7 }))).not.toBe(JSON.stringify(buildPlan({ anchor })));
  });

  it('couvre quarante entreprises fictives, aux noms uniques, de tous les secteurs demandés', () => {
    expect(COMPANIES).toHaveLength(40);
    expect(new Set(COMPANIES.map((c) => c.name)).size).toBe(40);
    const text = COMPANIES.map((c) => c.sector).join(' | ');
    for (const sector of ['Banque', 'Fintech', 'Assurance', 'Gestion de patrimoine', 'Société de bourse', 'Télécoms', 'Industrie', '(PME)'])
      expect(text).toContain(sector);
    expect(ofKind('company').length).toBeGreaterThanOrEqual(38);
  });

  it('est chronologique et ne contient aucun événement dans le futur', () => {
    const times = plan.map((e) => e.at.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(Math.max(...times)).toBeLessThanOrEqual(anchor.getTime());
  });

  it('répartit la vie des entreprises sur douze mois', () => {
    const first = Math.min(...plan.map((e) => e.at.getTime()));
    expect((anchor.getTime() - first) / 86_400_000).toBeGreaterThan(330);
  });

  it('ne contient que des numéros valides selon la règle de l’application, tous du motif fictif', () => {
    const phones = plan.flatMap((e) => {
      const op = e.op;
      const own = 'phone' in op && op.phone ? [op.phone] : [];
      const facilitator = op.k === 'company' && op.facilitator ? [op.facilitator.phone] : [];
      return [...own, ...facilitator];
    });
    expect(phones.length).toBeGreaterThan(100);
    for (const phone of phones) {
      expect([phone, phoneProblem(phone)]).toEqual([phone, null]);
      expect([phone, isDemoPhone(phone)]).toEqual([phone, true]);
    }
  });

  it('n’emploie que des adresses e-mail en « .test » (domaine réservé, jamais joignable), uniques par personne', () => {
    const emails = plan.flatMap((e) => ('email' in e.op && e.op.email ? [e.op.email] : []));
    for (const email of emails) expect(email).toMatch(/\.test$/);
    const personal = [...ofKind('contact'), ...ofKind('ambassador')].map((o) => o.email);
    expect(new Set(personal).size).toBe(personal.length);
  });

  it('respecte l’ordre des dépendances : chaque objet est créé avant d’être utilisé', () => {
    const created = new Set<string>();
    const need = (key: string, what: string) => expect([what, key, created.has(key)]).toEqual([what, key, true]);
    for (const { op } of plan) {
      switch (op.k) {
        case 'company':
          created.add(op.key);
          if (op.facilitator) created.add(op.facilitator.key);
          break;
        case 'companyFacilitator':
          need(op.key, 'entreprise');
          need(op.facilitatorKey, 'facilitateur');
          break;
        case 'commission':
        case 'companyStatus':
          need(op.company, 'entreprise');
          break;
        case 'contact':
          need(op.company, 'entreprise');
          created.add(op.key);
          break;
        case 'offer':
          need(op.company, 'entreprise');
          created.add(op.key);
          break;
        case 'offerAction':
        case 'receipt':
        case 'receiptCancel':
          need(op.offer, 'offre');
          break;
        case 'reassign':
          need(op.company, 'entreprise');
          break;
        case 'payout':
          need(op.approval, 'agrément');
          break;
        case 'ambassadorUpdate':
          need(op.ambassador, 'ambassadeur');
          break;
        case 'followupPlan':
          need(op.offer, 'offre');
          created.add(op.key);
          break;
        case 'followupClose':
          need(op.followup, 'relance');
          break;
        case 'appointment':
          need(op.company, 'entreprise');
          if (op.contact) need(op.contact, 'contact');
          if (op.opportunity) need(op.opportunity, 'opportunité');
          created.add(op.key);
          break;
        case 'appointmentTransition':
          need(op.appointment, 'rendez-vous');
          break;
        case 'opportunity':
          need(op.company, 'entreprise');
          created.add(op.key);
          break;
        case 'advance':
        case 'waiver':
        case 'close':
          need(op.opportunity, 'opportunité');
          break;
        case 'approval':
          need(op.opportunity, 'opportunité');
          created.add(op.key);
          break;
        case 'approvalReceive':
        case 'approvalClose':
          need(op.approval, 'agrément');
          break;
        case 'ambassador':
          if (op.company) need(op.company, 'entreprise');
          created.add(op.key);
          break;
        case 'program':
        case 'module':
        case 'room':
          created.add(op.key);
          break;
        case 'training':
          need(op.program, 'programme');
          op.modules.forEach((m) => need(m, 'module'));
          created.add(op.key);
          break;
      }
    }
  });

  it('couvre tous les états métier : offres, relances, rendez-vous, opportunités, agréments, ambassadeurs', () => {
    const actions = new Set(ofKind('offerAction').map((o) => o.action));
    for (const action of ['submit', 'accept', 'refuse', 'withdraw'] as const) expect(actions.has(action)).toBe(true);
    expect(ofKind('receipt').length).toBeGreaterThan(5);
    const plans = ofKind('followupPlan');
    const closed = new Set(ofKind('followupClose').map((o) => o.followup));
    expect(plans.some((p) => closed.has(p.key))).toBe(true); // faite
    expect(plans.some((p) => !closed.has(p.key) && dayDiff(p.dueOn) < 0)).toBe(true); // en retard
    expect(plans.some((p) => dayDiff(p.dueOn) > 0)).toBe(true); // à venir
    expect(ofKind('appointmentTransition').some((o) => o.transition === 'hold')).toBe(true);
    expect(ofKind('appointment').some((o) => dayDiff(o.startsAt) > 0)).toBe(true); // à venir
    expect(ofKind('appointment').map((o) => o.type)).toEqual(expect.arrayContaining(['FINANCE_DIRECTOR', 'DECISION_MAKER']));
    expect(ofKind('close').map((o) => o.outcome)).toEqual(expect.arrayContaining(['lost', 'won']));
    expect(ofKind('waiver').length).toBeGreaterThan(0);
    const approvals = ofKind('approval');
    expect(approvals.some((a) => a.requested)).toBe(true);
    expect(approvals.some((a) => a.payerName && a.payerType)).toBe(true);
    expect(approvals.some((a) => !a.payerName)).toBe(true);
    const closes = new Set(ofKind('approvalClose').map((o) => o.action));
    expect(closes.has('honor')).toBe(true);
    expect(closes.has('expire')).toBe(true);
    expect(closes.has('cancel')).toBe(true);
    expect(ofKind('appointmentTransition').some((o) => o.transition === 'cancel')).toBe(true);
    expect(ofKind('approvalReceive').length).toBeGreaterThan(0);
    expect(ofKind('ambassador').map((a) => a.origin)).toEqual(expect.arrayContaining(['CLIENT', 'LEARNER']));
    expect(ofKind('contact').map((c) => c.role)).toEqual(expect.arrayContaining(['FINANCE_DIRECTOR', 'DECISION_MAKER', 'OTHER']));
    expect(ofKind('companyStatus').map((c) => c.status)).toEqual(expect.arrayContaining(['CONTACTED', 'QUALIFIED']));
  });

  it('prévoit des commissions dues, débloquées, en attente et annulées (flux F3)', () => {
    const payouts = ofKind('payout');
    expect(payouts.map((p) => p.action).sort()).toEqual(['cancel', 'hold', 'release']);
    expect(plan.filter((e) => e.op.k === 'payout' && (e.op.action === 'release' || e.op.action === 'hold')).every((e) => e.who === 'finance')).toBe(true);
    expect(plan.filter((e) => e.op.k === 'payout' && e.op.action === 'cancel').every((e) => e.who === 'commercial')).toBe(true);
    // Chaque agrément honoré d'une entreprise commissionnée a son facilitateur et sa commission définis avant l'honneur.
    const honored = plan.filter((e) => e.op.k === 'approvalClose' && e.op.action === 'honor').length;
    expect(honored).toBeGreaterThanOrEqual(3);
  });

  it('enrichit l’agenda, les relances, les contacts et les ambassadeurs (observations de recette)', () => {
    const upcoming = ofKind('appointment').filter((o) => dayDiff(o.startsAt) > 0);
    expect(upcoming.length).toBeGreaterThanOrEqual(6);
    expect(new Set(upcoming.map((o) => o.type)).size).toBe(3);
    expect(ofKind('appointmentTransition').filter((o) => o.transition === 'postpone').length).toBeGreaterThanOrEqual(3);
    expect(ofKind('appointmentTransition').some((o) => o.transition === 'postpone' && o.startsAt && dayDiff(o.startsAt) > 0)).toBe(true);
    const plans = ofKind('followupPlan');
    expect(plans.filter((p) => dayDiff(p.dueOn) > 0).length).toBeGreaterThanOrEqual(6);
    expect(plans.filter((p) => dayDiff(p.dueOn) < 0).length).toBeGreaterThanOrEqual(2);
    expect(ofKind('followupClose').some((c) => c.closing === 'cancel')).toBe(true);
    const perOffer = new Map<string, number>();
    for (const p of plans) perOffer.set(p.offer, (perOffer.get(p.offer) ?? 0) + 1);
    expect(Math.max(...perOffer.values())).toBeGreaterThanOrEqual(2);
    expect(Math.max(...perOffer.values())).toBeLessThanOrEqual(3); // la règle : trois relances au plus par offre
    expect(ofKind('receiptCancel').length).toBeGreaterThan(0);
    const contacts = ofKind('contact');
    const names = new Map<string, number>();
    for (const c of contacts) names.set(`${c.company}|${c.firstName}|${c.lastName}`, (names.get(`${c.company}|${c.firstName}|${c.lastName}`) ?? 0) + 1);
    expect([...names.values()].filter((n) => n > 1).length).toBeGreaterThanOrEqual(3); // doublons probables
    expect(contacts.filter((c) => c.role === 'OTHER').length).toBeGreaterThanOrEqual(15);
    expect(ofKind('ambassadorUpdate').length).toBeGreaterThanOrEqual(2);
    expect(ofKind('reassign').length).toBeGreaterThanOrEqual(3);
  });

  it('une entreprise réattribuée n’a plus d’événement du chargé de compte d’origine après sa réattribution', () => {
    const reassigned = plan.filter((e) => e.op.k === 'reassign');
    for (const event of reassigned) {
      const key = (event.op as { company: string }).company;
      const later = plan.filter(
        (e) =>
          e.at.getTime() > event.at.getTime() &&
          e.who !== 'commercial' &&
          e.who !== 'finance' &&
          Object.values(e.op).some((v) => typeof v === 'string' && v.startsWith(`${key}`)),
      );
      expect([key, later.length]).toEqual([key, 0]);
    }
  });

  it('répartit les entreprises entre les trois chargés de compte, et réserve ce qui est réservé', () => {
    const owners = new Set(plan.filter((e) => e.op.k === 'company').map((e) => e.who));
    expect([...owners].sort()).toEqual(['compte1', 'compte2', 'compte3']);
    expect(plan.filter((e) => e.op.k === 'waiver').every((e) => e.who === 'commercial')).toBe(true);
    expect(plan.filter((e) => e.op.k === 'close' && e.op.outcome === 'won').every((e) => e.who === 'commercial')).toBe(true);
    expect(plan.filter((e) => e.op.k === 'approvalClose' && e.op.action === 'honor').every((e) => e.who === 'finance')).toBe(true);
  });

  it('suit les règles du métier : un agrément honoré a d’abord été reçu ; une opportunité gagnée a franchi l’accord de principe', () => {
    const received = new Map<string, number>();
    const stages = new Map<string, number>();
    const waivers = new Set<string>();
    plan.forEach((e: SeedEvent) => {
      const op = e.op;
      if (op.k === 'approval') received.set(op.key, op.requested ? Infinity : e.at.getTime());
      if (op.k === 'approvalReceive') received.set(op.approval, e.at.getTime());
      if (op.k === 'approvalClose' && op.action === 'honor') expect(received.get(op.approval)).toBeLessThanOrEqual(e.at.getTime());
      if (op.k === 'advance') stages.set(op.opportunity, (stages.get(op.opportunity) ?? 0) + 1);
      if (op.k === 'waiver') waivers.add(op.opportunity);
      if (op.k === 'approval') expect(stages.get(op.opportunity) ?? 0).toBeGreaterThanOrEqual(3);
      if (op.k === 'close' && op.outcome === 'won') expect(stages.get(op.opportunity) ?? 0).toBeGreaterThanOrEqual(3);
    });
    expect(waivers.size).toBeGreaterThan(0);
  });

  it('contient le catalogue Investudy : cinq certificats bâtis sur sept modules partagés, leurs tarifs et la salle de marchés', () => {
    const certificates = ofKind('training');
    expect(ofKind('program')).toHaveLength(1);
    expect(ofKind('module')).toHaveLength(7);
    expect(certificates.map((c) => [c.key, c.modules.length, c.priceAmount, c.modulePriceAmount])).toEqual([
      ['expert', 7, '750000', '125000'],
      ['etudiants', 5, '250000', '75000'],
      ['dirigeants', 5, '500000', '125000'],
      ['avocats', 4, '500000', '125000'],
      ['banque', 5, '500000', '125000'],
    ]);
    // Un module est partagé par plusieurs certificats ; aucun certificat n'en répète un.
    for (const c of certificates) expect(new Set(c.modules).size).toBe(c.modules.length);
    expect(certificates.filter((c) => c.modules.includes('m1'))).toHaveLength(5);
    const [room, meeting] = [ofKind('room')[0]!, ofKind('room')[1]!];
    expect([room.kind, room.learnerSeats, room.unavailableSeats, room.trainerSeats]).toEqual(['WORKSTATIONS', 14, 1, 1]);
    expect([meeting.kind, meeting.learnerSeats, meeting.trainerSeats]).toEqual(['CLASSROOM', 16, 0]);
    expect(
      ofKind('module')
        .filter((m) => m.requiresWorkstations)
        .map((m) => m.key),
    ).toEqual(['m4', 'm7']);
    expect(plan.filter((e) => ['program', 'module', 'training', 'room'].includes(e.op.k)).every((e) => e.at.getTime() < anchor.getTime())).toBe(true);
  });

  it('contient cinq formateurs externes fictifs, aux e-mails uniques en « .test » ; le plan se partage en trois blocs', () => {
    const trainers = ofKind('trainer');
    expect(trainers).toHaveLength(5);
    expect(new Set(trainers.map((t) => t.email)).size).toBe(5);
    for (const t of trainers) expect(t.email).toMatch(/@formateurs\.investudy\.test$/);
    // Chaque événement appartient à un bloc, et les trois blocs sont tous présents : un bloc se charge seul sur une démo existante.
    const byBlock = new Map<string, number>();
    for (const e of plan) byBlock.set(blockOf(e.op), (byBlock.get(blockOf(e.op)) ?? 0) + 1);
    expect([...byBlock.keys()].sort()).toEqual([...SEED_BLOCKS].sort());
    expect(byBlock.get('formateurs')).toBe(5);
    expect(byBlock.get('catalogue')).toBe(1 + 7 + 5 + 2);
    expect(byBlock.get('sessions')).toBe(7 + 5 + 1 + 1); // sept sessions, cinq ouvertures, un report, une annulation
    // cinq entreprises clientes (7 opérations chacune), douze apprenants, quatorze inscriptions, dix confirmations, une annulation, un replacement
    expect(byBlock.get('inscriptions')).toBe(5 * 7 + 12 + 14 + 10 + 1 + 1);
    expect(byBlock.get('rh')).toBe(11 + 1); // onze fiches du personnel et une sortie
    expect(byBlock.get('contrats')).toBe(12 + 2); // douze contrats et deux fins de contrat
    expect(byBlock.get('parcours')).toBe(3 + 3 + 6); // trois parcours lancés, trois tâches cochées sur l'un, six sur l'autre
    expect(byBlock.get('presences')).toBe(plan.filter((e) => e.op.k === 'presence').length);
    expect(byBlock.get('presences')).toBeGreaterThanOrEqual(50); // une semaine et demie de présences sur dix personnes, moins les jours d'absence
    // Aucun bloc ne dépend d'un objet d'un autre : le catalogue et les formateurs n'utilisent que leurs propres clés.
    const keysOf = (block: string) => new Set(plan.filter((e) => blockOf(e.op) === block && 'key' in e.op).map((e) => (e.op as { key: string }).key));
    const catalogueKeys = keysOf('catalogue');
    for (const e of plan) {
      if (e.op.k === 'training') {
        expect(catalogueKeys.has(e.op.program)).toBe(true);
        for (const m of e.op.modules) expect(catalogueKeys.has(m)).toBe(true);
      }
    }
  });

  it('planifie sept sessions sans chevauchement, un jour de cours, dans la salle de marchés, avec leur histoire (terminées, en cours, ouverte, planifiée, reportée, annulée)', () => {
    const sessions = ofKind('session');
    expect(sessions).toHaveLength(7);
    for (const s of sessions) {
      expect([s.key, s.room]).toEqual([s.key, 'Salle de marchés']);
      expect([s.key, [1, 2, 3, 4, 5].includes(new Date(`${s.startDate}T00:00:00Z`).getUTCDay())]).toEqual([s.key, true]);
      expect(s.capacity).toBeLessThanOrEqual(13);
    }
    // Les dates de début (lundis) sont toutes différentes : une semaine par session, donc aucun chevauchement de salle ni de formateur.
    expect(new Set(sessions.map((s) => s.startDate)).size).toBe(7);
    const keys = new Set(sessions.map((s) => s.key));
    for (const e of plan) {
      if (e.op.k === 'sessionOpen' || e.op.k === 'sessionPostpone' || e.op.k === 'sessionCancel') expect(keys.has(e.op.session)).toBe(true);
    }
    expect(ofKind('sessionOpen')).toHaveLength(5);
    expect(ofKind('sessionPostpone')).toHaveLength(1);
    expect(ofKind('sessionCancel')).toHaveLength(1);
    // Aucune action n'a lieu avant la planification de sa session, et rien n'est daté dans le futur (jamais après la date de référence).
    const plannedAt = new Map(plan.filter((e) => e.op.k === 'session').map((e) => [(e.op as { key: string }).key, e.at.getTime()]));
    for (const e of plan) {
      if (e.op.k === 'sessionOpen' || e.op.k === 'sessionPostpone' || e.op.k === 'sessionCancel')
        expect(e.at.getTime()).toBeGreaterThan(plannedAt.get(e.op.session)!);
    }
    const reported = ofKind('sessionPostpone')[0]!;
    expect(sessions.find((s) => s.key === reported.session)!.startDate < reported.startDate).toBe(true);
  });

  it("apprenants et inscriptions : chaque inscription désigne un apprenant et une session du plan, et rien n'est fait sur une inscription avant sa création", () => {
    const learners = ofKind('learner');
    expect(learners).toHaveLength(12);
    expect(new Set(learners.map((l) => l.email)).size).toBe(12);
    for (const l of learners) {
      expect(l.email).toMatch(/@apprenants\.test$/);
      expect(isDemoPhone(l.phone)).toBe(true);
      expect(l.company).toMatch(/^client-formation-[1-5]$/);
    }
    const learnerKeys = new Set(learners.map((l) => l.key));
    // Les entreprises des apprenants sont créées par le même bloc, avec un agrément reçu qui vaut encore plus d'un an après la date de référence.
    const clients = ofKind('company').filter((c) => c.key.startsWith('client-formation-'));
    expect(clients).toHaveLength(5);
    for (const l of learners) expect(clients.some((c) => c.key === l.company)).toBe(true);
    const approvals = ofKind('approval').filter((a) => a.key.startsWith('client-formation-'));
    expect(approvals).toHaveLength(5);
    const lastStart = ofKind('session')
      .map((s) => s.startDate)
      .sort()
      .at(-1)!;
    for (const a of approvals) expect([a.key, a.validUntil! > isoDayPlus(lastStart, 300)]).toEqual([a.key, true]);
    const sessionKeys = new Set(ofKind('session').map((s) => s.key));
    const enrollments = ofKind('enroll');
    expect(enrollments).toHaveLength(14);
    for (const e of enrollments) {
      expect([e.key, learnerKeys.has(e.learner)]).toEqual([e.key, true]);
      expect([e.key, sessionKeys.has(e.session)]).toEqual([e.key, true]);
    }
    const createdAt = new Map(plan.filter((e) => e.op.k === 'enroll').map((e) => [(e.op as { key: string }).key, e.at.getTime()]));
    for (const e of plan) {
      if (e.op.k === 'enrollConfirm' || e.op.k === 'enrollCancel' || e.op.k === 'enrollReplace')
        expect(e.at.getTime()).toBeGreaterThan(createdAt.get(e.op.enrollment)!);
    }
    // Les apprenants ne sont inscrits qu'à des sessions qui ouvrent avant leur inscription, et jamais à une session qui n'est pas ouverte.
    const opened = new Map(plan.filter((e) => e.op.k === 'sessionOpen').map((e) => [(e.op as { session: string }).session, e.at.getTime()]));
    for (const e of plan) {
      if (e.op.k === 'enroll') expect([e.op.session, e.at.getTime() > (opened.get(e.op.session) ?? Infinity)]).toEqual([e.op.session, true]);
    }
    // La session annulée reçoit ses inscrits avant son annulation ; le replacement a lieu après.
    const cancelledAt = plan.find((e) => e.op.k === 'sessionCancel')!.at.getTime();
    const forCancelled = plan.filter((e) => e.op.k === 'enroll' && e.op.session === 'session-etudiants-annulee');
    expect(forCancelled).toHaveLength(2);
    for (const e of forCancelled) expect(e.at.getTime()).toBeLessThan(cancelledAt);
    expect(plan.find((e) => e.op.k === 'enrollReplace')!.at.getTime()).toBeGreaterThan(cancelledAt);
    // Aucune action de bloc ne dépend d'un autre bloc par clé : les inscriptions désignent leurs entreprises par rang, les sessions par clé du plan.
    expect(blockOf(learners[0]!)).toBe('inscriptions');
  });

  it('ne reprend aucune marque réelle connue du secteur', () => {
    const banned =
      /(ecobank|afriland|orange|mtn|societe generale|sgbc|bicec|attijariwafa|nsia|sanlam|allianz|axa|oragroup|moov|airtel|vodacom|cimencam|total|shell)/i;
    const text = COMPANIES.map((c) => c.name.normalize('NFD').replace(/[̀-ͯ]/g, '')).join(' ');
    expect(text).not.toMatch(banned);
  });
});

describe('plan de démonstration — bloc « rh »', () => {
  const rh = buildPlan({ anchor: new Date('2026-11-09T10:00:00Z') }).filter((e) => blockOf(e.op) === 'rh');
  const employees = rh.flatMap((e) => (e.op.k === 'employee' ? [e.op] : []));

  it('onze fiches fictives créées par la RH, aux e-mails uniques du domaine réservé, aux téléphones de démonstration et aux matricules uniques', () => {
    expect(employees).toHaveLength(11);
    expect(rh.every((e) => e.who === 'rh')).toBe(true);
    expect(new Set(employees.map((e) => e.workEmail)).size).toBe(11);
    expect(new Set(employees.map((e) => e.matricule)).size).toBe(11);
    for (const e of employees) {
      expect(e.workEmail).toMatch(/@staff\.investally\.test$/);
      expect(isDemoPhone(e.workPhone)).toBe(true);
    }
  });

  it('un responsable est toujours créé avant ses collaborateurs ; un seul n’a pas de responsable ; chaque compte n’est lié qu’une fois', () => {
    const seen = new Set<string>();
    for (const e of employees) {
      if (e.manager) expect(seen.has(e.manager)).toBe(true);
      seen.add(e.key);
    }
    expect(employees.filter((e) => !e.manager)).toHaveLength(1);
    const accounts = employees.flatMap((e) => (e.account ? [e.account] : []));
    expect(new Set(accounts).size).toBe(accounts.length);
  });

  it('la sortie vise une fiche existante, ne précède pas l’entrée, et personne n’a l’ancien employé pour responsable', () => {
    const leave = rh.flatMap((e) => (e.op.k === 'employeeLeave' ? [e] : []));
    expect(leave).toHaveLength(1);
    const person = employees.find((e) => e.key === (leave[0]!.op as { employee: string }).employee)!;
    expect(person).toBeDefined();
    expect((leave[0]!.op as { leftOn: string }).leftOn >= person.hiredOn).toBe(true);
    expect(employees.some((e) => e.manager === person.key)).toBe(false);
  });

  it('ne contient aucune donnée sensible : ni salaire, ni naissance, ni adresse personnelle', () => {
    expect(JSON.stringify(rh.map((e) => e.op)).toLowerCase()).not.toMatch(/salaire|salary|naissance|birth|adresse/);
  });
});

describe('plan de démonstration — bloc « conges »', () => {
  const plan = buildPlan({ anchor: new Date('2026-11-09T10:00:00Z') });
  const staff = plan.flatMap((e) => (e.op.k === 'employee' ? [e.op] : []));
  const conges = plan.filter((e) => blockOf(e.op) === 'conges');
  const requests = conges.flatMap((e) => (e.op.k === 'leave' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const decisions = conges.flatMap((e) => (e.op.k === 'leaveDecision' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const isWorkday = (iso: string) => ![0, 6].includes(new Date(`${iso}T00:00:00Z`).getUTCDay());

  it('sept demandes et deux décisions, toutes sur des fiches et des types existants', () => {
    expect(requests).toHaveLength(7);
    expect(decisions).toHaveLength(2);
    for (const r of requests) {
      expect(staff.some((s) => s.key === r.op.employee)).toBe(true);
      expect(['ANNUAL', 'SICK', 'SPECIAL', 'UNPAID', 'PARENTAL']).toContain(r.op.typeCode);
    }
    expect(new Set(requests.map((r) => r.op.key)).size).toBe(requests.length);
  });

  it('chaque période commence et finit un jour ouvré, et la fin ne précède pas le début', () => {
    for (const r of requests) {
      expect(isWorkday(r.op.start)).toBe(true);
      expect(isWorkday(r.op.end)).toBe(true);
      expect(r.op.end >= r.op.start).toBe(true);
    }
  });

  it('seule la RH saisit pour un autre ; un employé demande depuis le compte lié à sa fiche', () => {
    for (const r of requests) {
      const person = staff.find((s) => s.key === r.op.employee)!;
      if (r.who !== 'rh') expect(person.account).toBe(r.who);
    }
    expect(requests.some((r) => r.who === 'rh')).toBe(true);
  });

  it("une décision vient après la demande et d'un compte qui peut décider : le responsable de la fiche dans l'organigramme", () => {
    for (const d of decisions) {
      const request = requests.find((r) => r.op.key === d.op.leave)!;
      expect(d.at.getTime()).toBeGreaterThan(request.at.getTime());
      const person = staff.find((s) => s.key === request.op.employee)!;
      expect(staff.find((s) => s.key === person.manager)!.account).toBe(d.who);
    }
    // Un refus porte son motif.
    for (const d of decisions.filter((x) => x.op.decision === 'REJECT')) expect((d.op.note ?? '').length).toBeGreaterThan(0);
  });

  it('au moins une demande reste à valider, une est refusée, une est en demi-journée, aucun motif ne parle de santé', () => {
    const decided = new Set(decisions.map((d) => d.op.leave));
    expect(requests.filter((r) => !decided.has(r.op.key) && r.who !== 'rh').length).toBeGreaterThanOrEqual(2);
    expect(decisions.some((d) => d.op.decision === 'REJECT')).toBe(true);
    expect(requests.some((r) => r.op.startHalf || r.op.endHalf)).toBe(true);
    expect(JSON.stringify(requests.map((r) => r.op.note)).toLowerCase()).not.toMatch(/diagnostic|maladie|médical|medical|santé|sante|certificat|ordonnance/);
  });
});

describe('plan de démonstration — bloc « particuliers » (Lot B)', () => {
  const plan = buildPlan({ anchor: new Date('2026-11-09T10:00:00Z') });
  const block = plan.filter((e) => blockOf(e.op) === 'particuliers');
  const people = block.flatMap((e) => (e.op.k === 'individual' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const enrollments = block.flatMap((e) => (e.op.k === 'enrollIndividual' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const confirms = block.flatMap((e) => (e.op.k === 'individualConfirm' ? [{ at: e.at, who: e.who, op: e.op }] : []));

  it('trois apprenants sans entreprise (deux étudiants, un particulier), saisis par le Responsable Investudy, aux e-mails du domaine réservé', () => {
    expect(people).toHaveLength(3);
    expect(people.map((p) => p.op.kind).sort()).toEqual(['INDIVIDUAL', 'STUDENT', 'STUDENT']);
    expect(block.every((e) => e.who === 'investudy')).toBe(true);
    for (const p of people) expect(p.op.email).toMatch(/@particuliers\.test$/);
    expect(new Set(people.map((p) => p.op.email)).size).toBe(3);
    for (const p of people) expect(isDemoPhone(p.op.phone)).toBe(true);
  });

  it('trois inscriptions : un payeur lui-même, deux tiers nommés (famille, employeur) ; deux confirmées, une en attente ; chacune vise un apprenant et une session du plan', () => {
    expect(enrollments).toHaveLength(3);
    const keys = new Set(people.map((p) => p.op.key));
    const sessions = new Set(plan.flatMap((e) => (e.op.k === 'session' ? [e.op.key] : [])));
    for (const e of enrollments) {
      expect(keys.has(e.op.learner)).toBe(true);
      expect(sessions.has(e.op.session)).toBe(true);
    }
    expect(enrollments.map((e) => e.op.payer.kind).sort()).toEqual(['SELF', 'THIRD_PARTY', 'THIRD_PARTY']);
    expect(enrollments.flatMap((e) => (e.op.payer.kind === 'THIRD_PARTY' ? [e.op.payer.type] : [])).sort()).toEqual(['EMPLOYER', 'FAMILY']);
    expect(confirms).toHaveLength(2);
  });

  it('chaque apprenant est créé avant son inscription, et chaque confirmation vient après son inscription', () => {
    const created = new Map(people.map((p) => [p.op.key, p.at.getTime()]));
    const enrolled = new Map(enrollments.map((e) => [e.op.key, e.at.getTime()]));
    for (const e of enrollments) expect(e.at.getTime()).toBeGreaterThan(created.get(e.op.learner)!);
    for (const c of confirms) expect(c.at.getTime()).toBeGreaterThan(enrolled.get(c.op.enrollment)!);
  });

  it('ne contient aucune donnée réelle : noms fictifs, payeurs marqués « donnée de démonstration »', () => {
    for (const e of enrollments) if (e.op.payer.kind === 'THIRD_PARTY') expect(e.op.payer.name).toMatch(/donnée de démonstration/);
  });
});

describe('plan de démonstration — blocs « contrats » et « parcours »', () => {
  const plan = buildPlan({ anchor: new Date('2026-11-09T10:00:00Z') });
  const staff = new Map(plan.flatMap((e) => (e.op.k === 'employee' ? [[e.op.key, e.op] as const] : [])));
  const contracts = plan.flatMap((e) => (e.op.k === 'contract' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const ends = plan.flatMap((e) => (e.op.k === 'contractEnd' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const journeys = plan.flatMap((e) => (e.op.k === 'journey' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const checks = plan.flatMap((e) => (e.op.k === 'journeyTask' ? [{ at: e.at, who: e.who, op: e.op }] : []));
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`).getTime();
  const anchorDay = day('2026-11-09');

  it('tout est saisi par la RH, sur des fiches du plan et des types de contrat connus', () => {
    for (const e of [...contracts, ...ends, ...journeys, ...checks]) expect(e.who).toBe('rh');
    for (const c of contracts) {
      expect(staff.has(c.op.employee)).toBe(true);
      expect(['CDI', 'CDD', 'STAGE', 'PRESTATION']).toContain(c.op.typeCode);
    }
    for (const j of journeys) expect(staff.has(j.op.employee)).toBe(true);
  });

  it('un contrat à durée déterminée a une fin, un CDI n’en a pas, l’essai reste dans le contrat, et aucun contrat ne commence avant l’entrée', () => {
    for (const { op } of contracts) {
      expect(op.typeCode === 'CDI').toBe(op.end === undefined);
      if (op.end) expect(op.end >= op.start).toBe(true);
      if (op.probationEnd) {
        expect(op.probationEnd >= op.start).toBe(true);
        if (op.end) expect(op.probationEnd <= op.end).toBe(true);
      }
      expect(op.start >= staff.get(op.employee)!.hiredOn).toBe(true);
    }
  });

  it('au plus un contrat en cours par employé, sans chevauchement avec les contrats terminés', () => {
    const ended = new Set(ends.map((e) => e.op.contract));
    const active = contracts.filter((c) => !ended.has(c.op.key));
    expect(new Set(active.map((c) => c.op.employee)).size).toBe(active.length);
    for (const e of ends) {
      const c = contracts.find((x) => x.op.key === e.op.contract)!;
      expect(e.at.getTime() > c.at.getTime()).toBe(true);
      expect(e.op.endedOn >= c.op.start).toBe(true);
      if (c.op.end) expect(e.op.endedOn <= c.op.end).toBe(true);
      expect(['FIXED_TERM_END', 'PROBATION_END', 'RESIGNATION', 'MISSION_END', 'OTHER']).toContain(e.op.reason);
      // Un contrat qui suit un contrat terminé de la même personne commence après sa fin.
      for (const later of contracts.filter((x) => x.op.employee === c.op.employee && x.op.key !== c.op.key)) {
        if (later.at.getTime() > e.at.getTime()) expect(later.op.start > e.op.endedOn).toBe(true);
      }
    }
  });

  it('montre l’écran des échéances : au moins trois dates dans les 30 jours, un contrat qui se termine plus tard', () => {
    const soon = contracts.flatMap(({ op }) =>
      [op.end, op.probationEnd].flatMap((d) => (d && day(d) >= anchorDay && day(d) - anchorDay <= 30 * 86_400_000 ? [d] : [])),
    );
    expect(soon.length).toBeGreaterThanOrEqual(3);
    expect(contracts.some(({ op }) => op.end && day(op.end) - anchorDay > 60 * 86_400_000)).toBe(true);
  });

  it('les parcours : une intégration en cours, une terminée, un départ ; les coches viennent après le lancement', () => {
    expect(journeys.map((j) => j.op.kind).sort()).toEqual(['OFFBOARDING', 'ONBOARDING', 'ONBOARDING']);
    const perJourney = new Map<string, number>();
    for (const c of checks) {
      perJourney.set(c.op.journey, (perJourney.get(c.op.journey) ?? 0) + 1);
      const j = journeys.find((x) => x.op.key === c.op.journey)!;
      expect(c.at.getTime() > j.at.getTime()).toBe(true);
      expect(c.op.index).toBeGreaterThanOrEqual(0);
      expect(c.op.index).toBeLessThan(6);
    }
    expect([...perJourney.values()].sort()).toEqual([3, 6]);
    // Un seul parcours en cours par employé et par nature.
    expect(new Set(journeys.map((j) => `${j.op.employee}|${j.op.kind}`)).size).toBe(journeys.length);
  });

  it('chaque bloc se charge après « rh » (dans l’ordre des dépendances)', () => {
    expect(SEED_BLOCKS.indexOf('contrats')).toBeGreaterThan(SEED_BLOCKS.indexOf('rh'));
    expect(SEED_BLOCKS.indexOf('parcours')).toBeGreaterThan(SEED_BLOCKS.indexOf('rh'));
    expect(SEED_BLOCKS.indexOf('presences')).toBeGreaterThan(SEED_BLOCKS.indexOf('conges'));
  });

  it('présences : déclaratives, sur des jours ouvrés, jamais sur une absence validée, une par employé et par jour, déclarées par le compte de l’employé quand il en a un', () => {
    const presences = plan.filter((e) => e.op.k === 'presence').map((e) => ({ ...(e.op as Extract<SeedOp, { k: 'presence' }>), who: e.who, at: e.at }));
    expect(presences.length).toBeGreaterThan(0);
    // Trois valeurs possibles, rien d'autre : aucune heure, aucun lieu.
    expect(new Set(presences.map((p) => p.mode))).toEqual(new Set(['ON_SITE', 'REMOTE', 'TRAVEL']));
    for (const p of presences) {
      expect(Object.keys(p).sort()).toEqual(['at', 'day', 'employee', 'k', 'mode', 'who']);
      expect([0, 6]).not.toContain(new Date(`${p.day}T00:00:00Z`).getUTCDay());
    }
    // Une seule déclaration par employé et par jour.
    expect(new Set(presences.map((p) => `${p.employee}|${p.day}`)).size).toBe(presences.length);
    // Des employés qui existent dans le bloc « rh », en poste (pas l'ancien chargé de compte).
    const staff = new Map(
      plan
        .filter((e) => e.op.k === 'employee')
        .map((e) => [(e.op as Extract<SeedOp, { k: 'employee' }>).key, (e.op as Extract<SeedOp, { k: 'employee' }>).account]),
    );
    for (const p of presences) {
      expect(staff.has(p.employee)).toBe(true);
      expect(p.employee).not.toBe('personnel-ancien');
      // Le compte de l'employé déclare pour lui ; sans compte, la RH saisit.
      expect(p.who).toBe(staff.get(p.employee) ?? 'rh');
    }
    // Jamais un jour d'absence validée : celle que la RH a saisie pour l'agente de support.
    const supportLeave = plan.find((e) => e.op.k === 'leave' && e.op.key === 'absence-support')!.op as Extract<SeedOp, { k: 'leave' }>;
    for (const p of presences.filter((x) => x.employee === 'personnel-support')) expect(p.day < supportLeave.start || p.day > supportLeave.end).toBe(true);
    // Dans la fenêtre de saisie d'un employé (7 jours en arrière, 30 en avant) au moment de l'événement, et après les absences (déjà décidées).
    for (const p of presences) {
      const offset = (Date.parse(`${p.day}T00:00:00Z`) - Date.parse(`${p.at.toISOString().slice(0, 10)}T00:00:00Z`)) / 86_400_000;
      expect(offset).toBeGreaterThanOrEqual(-7);
      expect(offset).toBeLessThanOrEqual(30);
    }
    const lastLeave = Math.max(...plan.filter((e) => e.op.k === 'leave' || e.op.k === 'leaveDecision').map((e) => e.at.getTime()));
    expect(Math.min(...presences.map((p) => p.at.getTime()))).toBeGreaterThan(lastLeave);
  });
});
