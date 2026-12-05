> Public-access update: homepage and service pages are now intended for anonymous visitors. Previous invitation-only viewing instructions below describe the earlier private release. For the current audience and approval workflow, follow PUBLIC-ACCESS-VERIFICATION.md. Private data still requires approved membership.

# Existing GitHub repository and team workflow

Use https://github.com/anandp0585401/IIM-Lucknow-Student-Affairs-Portal . Keep the
original app intact. Native Site source belongs under deploy/native-gpt-site in
that repository; it also has its own Sites-managed source repository. These
repositories are distinct. A GitHub push alone does not publish a Site version.

Members create a task branch from the reviewed branch, change only their scope,
run tests/build/validation, commit, push without force and open a pull request.
Member 1 reviews technical changes; Member 3 reviews visuals; Member 4 reproduces
the student/officer scenarios. Member 2 contributes actual research evidence via
documentation PRs. Do not commit .env, .local, downloaded record exports, node_modules,
dist, provider tokens, or user passwords. Review generated migrations before
publishing; Site editors can inspect live data and must be trusted collaborators.
