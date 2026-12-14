import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { CreateUserUseCase } from '../modules/iam/application/create-user.use-case';
import { RoleCode } from '@investally/acces';
import { seedCore } from '../modules/iam/infrastructure/seed-core';
import { PrismaService } from '../platform/prisma.service';
import { UuidV7Generator } from '../platform/uuid-v7-generator';
import { askHidden, parseAdminArgs } from './create-admin.logic';

/**
 * Crée un compte d'administration (D93) : un administrateur des comptes (le premier, puis le second : il en faut deux pour
 * la validation à deux, sans compte partagé), un superviseur, ou le compte de secours (seulement ici). Seule voie hors
 * validation à deux : elle exige l'accès au serveur.
 *   pnpm crm-api build
 *   pnpm crm-api admin:create -- --email prenom.nom@exemple.test --name "Prénom Nom" [--role=administrateur|superviseur|secours]
 * Mot de passe : saisie masquée, ou variable BOOTSTRAP_ADMIN_PASSWORD (automatisation). Aucun mot de passe par défaut,
 * jamais affiché ni stocké en clair. Au premier accès, le MFA est obligatoire : l'administrateur enrôle son application.
 */
async function main() {
  const { email, name, role } = parseAdminArgs(process.argv.slice(2));
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? (await askHidden('Mot de passe (12 caractères minimum, saisie masquée) : '));
  if (!process.env.BOOTSTRAP_ADMIN_PASSWORD) {
    const again = await askHidden('Confirmez le mot de passe : ');
    if (again !== password) throw new Error('Les deux saisies ne correspondent pas');
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    // Garantit l'existence des rôles (idempotent) : la création échouerait sinon.
    await seedCore(app.get(PrismaService), new UuidV7Generator());
    const created = await app.get(CreateUserUseCase).execute({
      email,
      displayName: name,
      password,
      // D93 (CPT4-1, CPT4-3) : un compte d'administration, sans accès métier ; le premier et le second administrateur naissent
      // ici, sur le serveur ; le compte de secours aussi, et seulement ici (CPT4-5).
      roles: [role],
      actor: { userId: null, sessionId: null, ipAddress: 'cli', device: 'cli:admin:create' },
    });
    const libelle = role === RoleCode.EmergencyAdmin ? 'Compte de secours' : role === RoleCode.Supervisor ? 'Superviseur' : 'Administrateur des comptes';
    console.log(`${libelle} créé : ${created.email} (identifiant ${created.id}).`);
    if (role === RoleCode.EmergencyAdmin) {
      console.log(
        "Chaque connexion de ce compte alertera tous les administrateurs et superviseurs (bandeau et e-mail). Consignez son détenteur et l'emplacement de l'enveloppe hors du dépôt.",
      );
    }
    console.log("À la première connexion, il devra enrôler son application d'authentification (MFA obligatoire).");
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  // Message seulement : jamais de trace qui pourrait contenir des valeurs de requête.
  console.error(`Échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
  process.exitCode = 1;
});
