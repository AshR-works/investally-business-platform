import type { PrismaService } from '../platform/prisma.service';
import { BilanJournaux, planifierJournaux } from './journaux.logic';

/**
 * Crée dans une société les comptes ajoutés par D111 et les journaux AC, VE, BQ1, CA et OD (R1c-1), en une transaction. Idempotent :
 * ne modifie jamais un compte ni un journal existant. À lancer après l'import du plan, dont BQ1 prend le compte 521000.
 * Partagé par la pile de démonstration (journaux-demo) et l'installation d'une société (installer-journaux, D132).
 */
export async function installerJournaux(prisma: PrismaService, dossierId: string): Promise<BilanJournaux> {
  return prisma.run(async () => {
    const comptes = await prisma.db.compte.findMany({ where: { dossierId }, select: { id: true, numero: true } });
    const journaux = await prisma.db.journal.findMany({ where: { dossierId }, select: { code: true } });
    const plan = planifierJournaux(new Set(comptes.map((c) => c.numero)), new Set(journaux.map((j) => j.code)));
    const ids = new Map(comptes.map((c) => [c.numero, c.id]));
    for (const c of plan.comptes) {
      const cree = await prisma.db.compte.create({ data: { dossierId, numero: c.numero, libelle: c.libelle }, select: { id: true } });
      ids.set(c.numero, cree.id);
    }
    for (const j of plan.journaux) {
      await prisma.db.journal.create({
        data: { dossierId, code: j.code, libelle: j.libelle, type: j.type, compteContrepartieId: j.contrepartie ? ids.get(j.contrepartie) : null },
      });
    }
    return {
      comptesCrees: plan.comptes.map((c) => c.numero),
      journauxCrees: plan.journaux.map((j) => j.code),
      journauxPresents: journaux.map((j) => j.code).sort(),
      journauxSansContrepartie: plan.sansContrepartie,
    };
  });
}
