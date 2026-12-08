# Nexus

Nexus is een programma-creatiewebsite met Supabase-login.

## Functies

- Gebruikers kunnen een account maken en inloggen
- Gebruikers kunnen gedeelde programma's toevoegen
- Alleen beheerders zien het beheergebied
- Beheerders kunnen programma's verwijderen en gebruikers bekijken

## Supabase instellen

1. Open de SQL-editor in Supabase
2. Voer de volledige inhoud van `supabase.sql` uit
3. Maak daarna jouw account aan via de Nexus-site
4. Promoveer jouw account tot beheerder met:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'JOUW_E_MAIL'
);
```
5. Log opnieuw in op Nexus

## Publiceren

GitHub Pages gebruikt de `main` branch en `/ (root)`.
