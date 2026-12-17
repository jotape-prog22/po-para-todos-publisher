// Confere o ótimo por outro método: programação dinâmica exata (Held-Karp) nas 27 capitais, distâncias em milímetros.
// Guarda só duas camadas (conjuntos de k e k+1 cidades), indexadas por posição combinatória: ~2 GB em vez de ~14 GB.
// cc -O3 -o /tmp/hk held_karp.c && /tmp/hk < dados/distancias_mm.txt      (imprime o comprimento da menor volta)
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
typedef int64_t L; typedef uint32_t U;
static L d[32][32]; static uint64_t C[32][32];
static inline uint64_t pos(U s) { uint64_t r = 0; int k = 1; while (s) { int b = __builtin_ctz(s); r += C[b][k++]; s &= s - 1; } return r; }
int main(void) {
  int n; if (scanf("%d", &n) != 1) return 1;
  for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) if (scanf("%lld", (long long *)&d[i][j]) != 1) return 1;
  for (int i = 0; i < 32; i++) { C[i][0] = 1; for (int j = 1; j < 32; j++) C[i][j] = i ? C[i - 1][j - 1] + C[i - 1][j] : 0; }
  int m = n - 1; uint64_t estados = 0;          // cidade m é a partida; as outras são 0..m-1
  L *a = malloc(sizeof(L) * m); for (int j = 0; j < m; j++) a[j] = d[m][j];
  for (int k = 1; k < m; k++) {                  // a: conjuntos com k cidades, k valores por conjunto (o j-ésimo bit é a última)
    uint64_t N = C[m][k + 1]; L *b = malloc(sizeof(L) * N * (k + 1)); if (!b) return 2; estados += N * (k + 1);
    U s = (1u << (k + 1)) - 1;
    for (uint64_t r = 0; r < N; r++) {
      int e[32], q = 0; for (U x = s; x; x &= x - 1) e[q++] = __builtin_ctz(x);
      for (int j = 0; j <= k; j++) {
        const L *p = a + pos(s ^ (1u << e[j])) * k; L melhor = INT64_MAX;
        for (int i = 0, h = 0; i <= k; i++) if (i != j) { L v = p[h++] + d[e[i]][e[j]]; if (v < melhor) melhor = v; }
        b[r * (k + 1) + j] = melhor;
      }
      U c = s & -s, t = s + c; s = (((t ^ s) >> 2) / c) | t;
    }
    free(a); a = b; fprintf(stderr, "%d ", k + 1);
  }
  L melhor = INT64_MAX; for (int j = 0; j < m; j++) if (a[j] + d[j][m] < melhor) melhor = a[j] + d[j][m];
  printf("\nmenor volta: %.6f km (%llu estados)\n", melhor / 1e6, (unsigned long long)estados); return 0;
}
