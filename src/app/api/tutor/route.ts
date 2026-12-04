import { NextRequest, NextResponse } from "next/server";
import { classifyPoint, formatPointCoords, formatSigned } from "@/lib/gd-math";
import {
  SpotlightTarget,
  TutorApiResponse,
  TutorDirectorCommand,
} from "@/lib/director";
import { getAuthenticatedUser } from "@/lib/auth";
import { acquireConcurrencySlot, checkRateLimit } from "@/lib/rate-limit";
import type { TutorAction, TutorContextPacket } from "@/lib/tutor-types";
import {
  buildGroundedPromptContext,
  sanitizeTutorContext,
  validateTutorActions,
} from "@/lib/server/tutor-context-resolver";

interface ContextPoint {
  label: string;
  x: number;
  y: number;
  z: number;
}

function clampCoord(n: number): number {
  return Math.max(-5, Math.min(5, Math.round(n * 2) / 2));
}

function extractPointFromText(text: string): ContextPoint | null {
  // Matches: (A)(+2; -3; +4) or A(2, -3, 4) or ponto (2; 5; 3)
  const named = text.match(
    /\(?([A-Za-z])\)?\s*\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)/
  );
  if (named) {
    return {
      label: named[1].toUpperCase(),
      x: clampCoord(Number(named[2].replace(",", "."))),
      y: clampCoord(Number(named[3].replace(",", "."))),
      z: clampCoord(Number(named[4].replace(",", "."))),
    };
  }
  const unnamed = text.match(
    /\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)/
  );
  if (unnamed) {
    return {
      label: "A",
      x: clampCoord(Number(unnamed[1].replace(",", "."))),
      y: clampCoord(Number(unnamed[2].replace(",", "."))),
      z: clampCoord(Number(unnamed[3].replace(",", "."))),
    };
  }
  return null;
}

function buildLocalDirectorResponse(
  question: string,
  contextPoints?: ContextPoint[]
): TutorApiResponse {
  const q = question.toLowerCase();
  const primary = contextPoints?.[0] ?? { label: "A", x: 2, y: 4, z: 3 };

  // 1. Custom coordinates explicitly typed by the student!
  const parsed = extractPointFromText(question);
  if (parsed) {
    const info = classifyPoint(parsed.x, parsed.y, parsed.z, parsed.label);
    let target: SpotlightTarget = "point_space";
    let caption = `${formatPointCoords(parsed.label, parsed.x, parsed.y, parsed.z)} · ${info.shortBadge}`;
    if (q.includes("afast")) {
      target = "afastamento";
      caption = `Afastamento ${formatSigned(parsed.y)} (${parsed.y >= 0 ? "desce" : "sobe"} na LT!)`;
    } else if (q.includes("cota")) {
      target = "cota";
      caption = `Cota ${formatSigned(parsed.z)} (${parsed.z >= 0 ? "sobe" : "desce"} p/ ${parsed.label}')`;
    } else if (q.includes("absciss") || q.includes("chamada")) {
      target = "abscissa";
      caption = `Linha de Chamada em x = ${formatSigned(parsed.x)}`;
    } else if (info.bisector === "B24") {
      target = "coincident";
      caption = `2º Bissetor: ${parsed.label} ≡ ${parsed.label}' coincidem!`;
    }

    const wantFold = q.includes("épur") || q.includes("epur") || q.includes("rebat");
    return {
      professor: "monge",
      source: "local-monge",
      answer: `Coloquei ${formatPointCoords(parsed.label, parsed.x, parsed.y, parsed.z)} ao vivo no laboratório e destaquei para você! Ele está em ${info.title}. ${info.spatialDescription} ${info.epuraDescription}`,
      director: {
        points: [parsed],
        connectLine: false,
        foldAngle: wantFold ? 90 : 0,
        showXYZ: true,
        showBisectors: Boolean(info.bisector),
        cameraPreset: wantFold ? "front" : "iso",
        spotlight: {
          target,
          pointLabel: parsed.label,
          caption,
          professor: "monge",
        },
      },
    };
  }

  // 2. Exercício 1 da UERJ
  if (
    q.includes("exercício 1") ||
    q.includes("exercicio 1") ||
    q.includes("ex 1") ||
    q.includes("ex. 1") ||
    q.includes("origem")
  ) {
    return {
      professor: "epura",
      source: "local-monge",
      answer:
        "Carreguei o Exercício 1 da sua Aula 1 da UERJ e circulei a Origem O(0; 0; 0)! Repare que (A)(+2; +5; +3) está no 1º Diedro e (B)(−2; −5; −3) está no 3º Diedro com todos os sinais opostos. Por isso a reta (r) atravessa a Linha de Terra exatamente na origem — na épura, r e r' se cruzam sobre a LT em x = 0!",
      director: {
        presetId: "uerj-ex1",
        foldAngle: q.includes("épur") || q.includes("epur") ? 90 : 0,
        cameraPreset: q.includes("épur") || q.includes("epur") ? "front" : "iso",
        showXYZ: true,
        spotlight: {
          target: "origin",
          caption: "Origem O(0;0;0): r e r' cruzam a LT aqui!",
          professor: "epura",
        },
      },
    };
  }

  // 3. Exercício 2 da UERJ (Colinearidade!)
  if (
    q.includes("exercício 2") ||
    q.includes("exercicio 2") ||
    q.includes("ex 2") ||
    q.includes("ex. 2") ||
    q.includes("colinear") ||
    q.includes("triângulo") ||
    q.includes("triangulo")
  ) {
    return {
      professor: "epura",
      source: "local-monge",
      answer:
        "Olha o Exercício 2 da UERJ destacado no laboratório! Acendi também o 1º Bissetor (β₁₃). Muita gente acha que 3 pontos viram triângulo, mas de (A) para (B) e de (B) para (C) cada coordenada sobe exatamente +1. Eles são COLINEARES — formam uma única reta no 1º Diedro paralela a β₁₃!",
      director: {
        presetId: "uerj-ex2",
        showBisectors: true,
        showXYZ: true,
        foldAngle: q.includes("épur") || q.includes("epur") ? 90 : 0,
        spotlight: {
          target: "line",
          caption: "3 pontos COLINEARES paralelos a β₁₃!",
          professor: "epura",
        },
      },
    };
  }

  // 4. Paralelo 3D Computação (Y-Up) vs GD (Z-Up)
  if (
    q.includes("y-up") ||
    q.includes("z-up") ||
    q.includes("unity") ||
    q.includes("three") ||
    q.includes("computa") ||
    q.includes("blender") ||
    q.includes("altura")
  ) {
    return {
      professor: "monge",
      source: "local-monge",
      answer:
        "Exatamente! Na computação gráfica de jogos e WebGL (Three.js, Unity, OpenGL), a altura é Y (Y-Up). Já na Geometria Descritiva da UERJ, Engenharia e Blender/CAD usa-se Z-Up: X é Abscissa, Y é Afastamento (frente/trás) e Z é Cota (altura — circulada agora no Lab!). Para converter GD (x; y; z) para Three.js, troque Y com Z: Vector3(x, z, y)!",
      director: {
        showXYZ: true,
        foldAngle: 0,
        cameraPreset: "iso",
        spotlight: {
          target: "cota",
          pointLabel: primary.label,
          caption: "Em GD (Z-Up), Altura = Cota (+Z)!",
          professor: "monge",
        },
      },
    };
  }

  // 5. Linha de Terra
  if (q.includes("linha de terra") || /\blt\b/.test(q)) {
    return {
      professor: "monge",
      source: "local-monge",
      answer:
        "Circulei a Linha de Terra (LT) no espaço 3D e na Épura 2D! Ela é a reta de interseção entre o chão horizontal (π) e a parede vertical (π') — a dobradiça em torno da qual o plano horizontal gira 90° para formar a épura. Toda medida de cota e afastamento parte perpendicularmente dela!",
      director: {
        foldAngle: 0,
        showXYZ: true,
        spotlight: {
          target: "lt",
          caption: "Linha de Terra (LT): dobradiça de π e π'",
          professor: "monge",
        },
      },
    };
  }

  // 6. Afastamento (e por que +Y desce na épura!)
  if (q.includes("afastamento") || q.includes("desce") || q.includes("invert")) {
    const fold = q.includes("3d") ? 0 : 90;
    return {
      professor: "monge",
      source: "local-monge",
      answer: `Destaquei o Afastamento do ponto (${primary.label}) e rebati a épura para você ver ao vivo! Afastamento é a distância até a parede vertical π' (2ª coordenada Y). Como o piso frontal gira 90° no sentido horário para baixo da LT, afastamento positivo (${formatSigned(primary.y)}) vai para ${primary.y >= 0 ? "ABAIXO" : "ACIMA"} da Linha de Terra!`,
      director: {
        foldAngle: fold,
        cameraPreset: fold >= 85 ? "front" : "iso",
        showXYZ: true,
        spotlight: {
          target: "afastamento",
          pointLabel: primary.label,
          caption: `Afastamento (${formatSigned(primary.y)}): +Y DESCE na LT!`,
          professor: "monge",
        },
      },
    };
  }

  // 7. Cota
  if (q.includes("cota")) {
    return {
      professor: "epura",
      source: "local-monge",
      answer: `Circulei a Cota de (${primary.label}) em destaque! A Cota é a 3ª coordenada (eixo Z): mede a altura do ponto em relação ao Plano Horizontal π. Como a parede vertical π' não gira no rebatimento, cota positiva sobe acima da LT (marcando ${primary.label}') e cota negativa desce abaixo da LT.`,
      director: {
        foldAngle: 0,
        showXYZ: true,
        spotlight: {
          target: "cota",
          pointLabel: primary.label,
          caption: `Cota (${formatSigned(primary.z)}): altura na parede π'`,
          professor: "epura",
        },
      },
    };
  }

  // 8. Abscissa / Linha de Chamada
  if (q.includes("abscissa") || q.includes("linha de chamada") || q.includes("chamada")) {
    return {
      professor: "epura",
      source: "local-monge",
      answer: `Circulei a Abscissa e a Linha de Chamada de (${primary.label})! A Abscissa é o 1º número (eixo X) medido sobre a Linha de Terra. Ela determina a coluna vertical perpendicular à LT onde ${primary.label}' e ${primary.label} ficam obrigatoriamente alinhados!`,
      director: {
        showXYZ: true,
        spotlight: {
          target: "abscissa",
          pointLabel: primary.label,
          caption: `Abscissa x=${formatSigned(primary.x)} · Linha de Chamada`,
          professor: "epura",
        },
      },
    };
  }

  // 9. Planos Bissetores (β₁₃ e β₂₄)
  if (q.includes("bissetor") || q.includes("coincid") || q.includes("simétr") || q.includes("simetr")) {
    const isB2 = q.includes("2") || q.includes("segundo") || q.includes("coincid");
    return {
      professor: "monge",
      source: "local-monge",
      answer: isB2
        ? "Acendi os planos bissetores e rebati para 90°! Olha o círculo sobre B ≡ B': no 2º Bissetor (β₂₄), o afastamento (−3) e a cota (+3) têm mesmo tamanho e sinais opostos. Quando o piso traseiro sobe no rebatimento, B cai exatamente em cima de B'!"
        : "Ativei os planos bissetores (a 45°) no laboratório! No 1º Bissetor (β₁₃), afastamento e cota são iguais (+3 e +3), deixando A' e A simétricos em relação à LT. Já no 2º Bissetor (β₂₄), B e B' coincidem no mesmo ponto!",
      director: {
        presetId: "bisectors",
        showBisectors: true,
        foldAngle: isB2 ? 90 : 0,
        cameraPreset: isB2 ? "front" : "iso",
        spotlight: {
          target: isB2 ? "coincident" : "point_space",
          pointLabel: isB2 ? "B" : "A",
          caption: isB2
            ? "2º Bissetor (β₂₄): B ≡ B' coincidem!"
            : "1º Bissetor (β₁₃): projeções simétricas!",
          professor: "monge",
        },
      },
    };
  }

  // 10. Specific Diedro requests (1º, 2º, 3º, 4º)
  if (q.includes("2º") || q.includes("segundo diedro") || q.includes("2o diedro")) {
    return {
      professor: "monge",
      source: "local-monge",
      answer:
        "Coloquei um ponto (A)(+1; −4; +3) no 2º Diedro (atrás da parede π' e acima do chão π) e destaquei o afastamento na épura! Repare que no 2º Diedro AMBAS as projeções A e A' ficam ACIMA da Linha de Terra porque o piso traseiro rebate para cima!",
      director: {
        points: [{ label: "A", x: 1, y: -4, z: 3 }],
        connectLine: false,
        foldAngle: 90,
        cameraPreset: "front",
        showXYZ: true,
        spotlight: {
          target: "afastamento",
          pointLabel: "A",
          caption: "2º Diedro (−;+): A e A' ficam ACIMA da LT!",
          professor: "monge",
        },
      },
    };
  }
  if (q.includes("3º") || q.includes("terceiro diedro") || q.includes("3o diedro")) {
    return {
      professor: "monge",
      source: "local-monge",
      answer:
        "Coloquei (A)(−1; −4; −3) no 3º Diedro (atrás de π' e abaixo de π)! Ele é o espelho exato do 1º Diedro: na épura, o afastamento negativo faz A subir ACIMA da LT e a cota negativa faz A' descer ABAIXO da LT!",
      director: {
        points: [{ label: "A", x: -1, y: -4, z: -3 }],
        connectLine: false,
        foldAngle: 90,
        cameraPreset: "front",
        showXYZ: true,
        spotlight: {
          target: "point_space",
          pointLabel: "A",
          caption: "3º Diedro (−;−): A sobe e A' desce!",
          professor: "monge",
        },
      },
    };
  }
  if (q.includes("4º") || q.includes("quarto diedro") || q.includes("4o diedro")) {
    return {
      professor: "monge",
      source: "local-monge",
      answer:
        "Coloquei (A)(+2; +4; −3) no 4º Diedro (à frente de π' e abaixo de π)! Como tanto o afastamento positivo quanto a cota negativa vão para baixo da LT, AMBAS as projeções A e A' ficam ABAIXO da Linha de Terra!",
      director: {
        points: [{ label: "A", x: 2, y: 4, z: -3 }],
        connectLine: false,
        foldAngle: 90,
        cameraPreset: "front",
        showXYZ: true,
        spotlight: {
          target: "point_space",
          pointLabel: "A",
          caption: "4º Diedro (+;−): A e A' ficam ABAIXO da LT!",
          professor: "monge",
        },
      },
    };
  }
  if (q.includes("diedro")) {
    return {
      professor: "monge",
      source: "local-monge",
      answer:
        "Carreguei um ponto em cada um dos 4 Diedros e girei a câmera para o Perfil! Dica de ouro: nos diedros ÍMPARES (1º e 3º), as projeções ficam em lados OPOSTOS da LT; nos PARES (2º e 4º), ficam do MESMO lado (2º acima, 4º abaixo)!",
      director: {
        presetId: "four-diedros",
        foldAngle: 0,
        cameraPreset: "profile",
        showXYZ: true,
        spotlight: {
          target: "lt",
          caption: "4 Diedros no sentido anti-horário em torno da LT",
          professor: "monge",
        },
      },
    };
  }

  // 11. Épura / Rebatimento
  if (q.includes("épura") || q.includes("epura") || q.includes("rebat")) {
    return {
      professor: "epura",
      source: "local-monge",
      answer:
        "Acionei o rebatimento de 90° agora mesmo para você assistir o espaço virar papel! O plano vertical π' fica fixo enquanto o chão horizontal π gira no sentido horário em torno da Linha de Terra — levando o afastamento positivo para baixo e o negativo para cima!",
      director: {
        foldAngle: 90,
        cameraPreset: "front",
        spotlight: {
          target: "afastamento",
          pointLabel: primary.label,
          caption: "Rebatimento 90°: o chão π girou para virar 2D!",
          professor: "epura",
        },
      },
    };
  }

  // 12. Default: Inspect current point on the board!
  const info = classifyPoint(primary.x, primary.y, primary.z, primary.label);
  return {
    professor: "monge",
    source: "local-monge",
    answer: `Circulei o ponto atual ${formatPointCoords(primary.label, primary.x, primary.y, primary.z)} na sua prancheta! Ele está em ${info.title}. ${info.spatialDescription} ${info.epuraDescription} Se quiser, digite qualquer coordenada como (P)(+3; -2; +4) ou peça para eu circular a Linha de Terra, Cota ou Afastamento!`,
    director: {
      spotlight: {
        target: "point_space",
        pointLabel: primary.label,
        caption: `${formatPointCoords(primary.label, primary.x, primary.y, primary.z)} · ${info.shortBadge}`,
        professor: "monge",
      },
    },
  };
}

function buildLocalCalcResponse(question: string): TutorApiResponse {
  const q = question.toLowerCase();

  if (q.includes("domínio") || q.includes("dominio")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "Domínio natural é o maior subconjunto de ℝ onde a fórmula de f(x) faz sentido sem quebrar nenhuma regra matemática: (1) denominador diferente de zero, (2) dentro de raiz de índice par maior ou igual a zero (≥ 0) e (3) dentro de logaritmo estritamente maior que zero (> 0)! Abra o Lab de Funções na função Raiz √x ou ln(x) para ver o domínio iluminado direto no eixo X.",
    };
  }
  if (q.includes("raiz") || q.includes("zero")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "A raiz (ou zero) de uma função é todo valor x do domínio tal que f(x) = 0. Geometricamente, são os pontos exatos onde o gráfico y = f(x) corta o eixo horizontal X! Por exemplo, em f(x) = 0,5x² − 2, as raízes são x = −2 e x = +2.",
    };
  }
  if (q.includes("intervalo") || q.includes("[a") || q.includes("]a") || q.includes("desigualdade") || q.includes("inequa")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "No intervalo fechado [a, b] = { x ∈ ℝ / a ≤ x ≤ b } os extremos a e b ENTRAM (bolinha fechada ●). No aberto ]a, b[ = { x ∈ ℝ / a < x < b } eles FICAM FORA (bolinha aberta ○). E nas desigualdades, lembre sempre: ao multiplicar ou dividir por um número negativo, o sinal da desigualdade inverte!",
    };
  }
  if (q.includes("afim") || q.includes("constante") || q.includes("inclina") || q.includes("tg") || q.includes("delta y")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "Na Função Constante f(x) = c, D_f = ℝ e Im_f = { c } (reta horizontal). Já na Função Afim f(x) = ax + b (a ≠ 0), o gráfico é uma reta com inclinação a = Δy/Δx = tg α (a > 0 sobe, a < 0 desce), raiz x = −b/a e Im_f = ℝ porque para qualquer y podemos escolher x = (y − b)/a e obter f((y − b)/a) = y!",
    };
  }
  if (q.includes("fatora") || q.includes("x²") || q.includes("x^2") || q.includes("sinais")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "Para resolver uma desigualdade quadrática como x² + x − 2 ≥ 0, primeiro fatoramos como (x + 2)(x − 1) ≥ 0 e analisamos os sinais de cada fator na reta! Para x ≤ −2 ambos são negativos ((−)·(−) = +) e para x ≥ 1 ambos são positivos ((+)·(+) = +), dando B = ]−∞, −2] ∪ [1, +∞[. Confira o Quadro de Sinais ao vivo no Lab → Reta Real!",
    };
  }
  if (q.includes("natural") || q.includes("raciona") || q.includes("inteiro") || q.includes("conjunto") || q.includes("número real") || q.includes("numero real")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "A hierarquia é ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ: Naturais ℕ = {1,2,3,...}; Inteiros ℤ = {...,−2,−1,0,1,2,...}; Racionais ℚ = {a/b | a,b ∈ ℤ e b ≠ 0} (frações!); e Irracionais 𝕀 (√2, π, e). Juntando ℚ ∪ 𝕀 formamos a reta real contínua ℝ, onde o Cálculo I acontece!",
    };
  }
  if (q.includes("limite") || q.includes("0/0") || q.includes("continuidade") || q.includes("tvi")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "O limite lim_{x→a} f(x) observa para onde a curva aponta perto de x = a, mesmo que exista um buraco aberto ali (como em (x²−1)/(x−1) onde 0/0 fatora para x + 1 → 2). Se o limite lateral esquerdo e direito batem com f(a), a função é contínua — e o TVI garante raiz sempre que uma função contínua em [a, b] troca de sinal!",
    };
  }
  if (q.includes("cadeia") || q.includes("derivad") || q.includes("tangente") || q.includes("secante") || q.includes("hôpital") || q.includes("hopital")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "A derivada f'(x₀) nasce quando o passo h da reta secante tende a zero e ela vira a reta tangente no ponto! Para funções compostas f(g(x)), a Regra da Cadeia diz: [f(g(x))]' = f'(g(x)) · g'(x) — derive de fora mantendo o recheio, depois multiplique pela derivada de dentro. No Lab de Funções você pode animar h → 0 ao vivo!",
    };
  }
  if (q.includes("integral") || q.includes("primitiva")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "A integral indefinida ∫ f(x) dx = F(x) + C busca toda família de primitivas cuja derivada devolve f(x). Nunca esqueça do '+ C', lembre que ∫ (1/x) dx = ln|x| + C, use Substituição (u) para inverter a Regra da Cadeia e Por Partes (∫ u dv = uv − ∫ v du) para produtos!",
    };
  }
  if (q.includes("nota") || q.includes("média") || q.includes("media") || q.includes("pf") || q.includes("prova") || q.includes("presen")) {
    return {
      professor: "monge",
      source: "local-calc",
      answer:
        "Pela regra do Prof. Mateus Spezia na UERJ: MP = (P1+P2+P3)/3 e presença mínima de 75%. Se MP ≥ 7 você passa direto; se MP < 3 reprova sem PF; se 3 < MP < 7 faz a PF (prevista p/ 20/04/2027) e precisa de MF = (MP+PF)/2 ≥ 5! Use o Simulador na aba Ementa & Notas para calcular na hora.",
    };
  }

  return {
    professor: "monge",
    source: "local-calc",
    answer:
      "Estou no modo Cálculo I (UERJ · Stewart & Guidorizzi)! Pode me perguntar sobre Pré-Cálculo (conjuntos ℕ⊂ℤ⊂ℚ⊂ℝ, intervalos [a,b], domínio natural, raiz de função), a Lista 1 (Q01–Q18), Limites 0/0, Derivadas, Regra da Cadeia, Integração Indefinida ou regras das provas P1/P2/P3/PF.",
  };
}

function buildLocalPhysicsResponse(question: string): TutorApiResponse {
  const q = question.toLowerCase();

  if (q.includes("bolt") || q.includes("100") || q.includes("engan")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "Nos 100 metros de Berlim (9,58 s), a velocidade média de Usain Bolt foi 100 / 9,58 ≈ 10,44 m/s (37,6 km/h). Mas nos primeiros 20 metros ele ainda está acelerando partindo do repouso (atrás de largadores mais rápidos!) e entre 60 m e 80 m atinge seu pico de ~12,27 m/s (44,2 km/h), passando todo mundo! A velocidade média 'achata' o filme da corrida inteira em um valor constante fictício — por isso precisamos da velocidade instantânea!",
    };
  }
  if (q.includes("delta") || q.includes("Δt") || q.includes("encolh") || q.includes("limite") || q.includes("instant")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "Para descobrir a velocidade exatamente no instante t, calculamos v_med = [x(t+Δt) − x(t)] / Δt e vamos encolhendo Δt → 0! Não podemos substituir Δt = 0 antes porque daria 0/0. Primeiro fatoramos um Δt lá em cima para cortar com o Δt do denominador (como em x = t³ ⇒ v_med = 3t² + 3t·Δt + Δt²), e só DEPOIS fazemos Δt → 0: tudo que sobra com Δt some e resta v(t) = 3t²!",
    };
  }
  if (q.includes("3t^4") || q.includes("3t⁴") || q.includes("tombo") || q.includes("n-1") || q.includes("potência") || q.includes("potencia") || q.includes("deriv")) {
    if (q.includes("constante") || q.includes("zero")) {
      return {
        professor: "monge",
        source: "local-physics",
        answer:
          "Uma função constante x(t) = c significa que o objeto ficou PARADO na mesma posição c o tempo todo! Logo Δx = c − c = 0 em qualquer intervalo e a velocidade v(t) = dc/dt = 0. Já para x(t) = t (isto é, 1·t¹), o expoente 1 tomba e sobra t⁰ = 1: derivada de t em relação a t é sempre 1!",
      };
    }
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "A regra de ouro da lousa é x = c·tⁿ ⇒ v = c·n·t^(n−1): 'tomba o expoente n multiplicando na frente e subtrai 1 do expoente'! Por exemplo, para x = 3t⁴: o 4 tomba e multiplica o 3 (3·4 = 12) e o expoente cai de 4 para 3, dando v = 12t³! Se houver soma de termos (como t² + t³), derive cada pedaço separado: 2t + 3t²!",
    };
  }
  if (q.includes("t^10") || q.includes("t¹⁰") || q.includes("aceler") || q.includes("cascata")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "A aceleração instantânea é a derivada da velocidade: a(t) = lim_{Δt→0} Δv/Δt = dv/dt! No exemplo da lousa, se x = t¹⁰, a primeira derivada dá a velocidade v = 10t⁹; derivando mais uma vez (o 9 tomba multiplicando o 10!), chegamos à aceleração a = 90t⁸!",
    };
  }
  if (q.includes("top 10") || q.includes("40t") || q.includes("-5t") || q.includes("q11")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "No Top 10 da lousa (que é a Questão 11 da Lista P1!), r(t) = (40t, −5t² + 30t). Derivando cada componente: v(t) = (40, −10t + 30) e a(t) = (0, −10). Na altura máxima (t > 0), vy = 0 ⇒ −10t + 30 = 0 ⇒ t = 3 s e ymax = −5(9)+30(3) = 45 m; bate no solo quando y = 0 ⇒ t(−5t+30)=0 ⇒ t = 6 s! De t=0 a 1 s, v_méd = (40, 25); de t=0 a 2 s, v_méd = (40, 20); já a_méd = (0, −10) = a(t) porque a aceleração é constante!",
    };
  }
  if (q.includes("a_méd") || q.includes("a_med") || q.includes("v_méd") || q.includes("v_med")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "No lançamento oblíquo 2D (como o Top 10), a componente vy(t) = −10t + 30 varia linearmente no tempo — então a velocidade média entre dois instantes NÃO é igual à velocidade instantânea em todo ponto (por ex., de 0 a 1 s dá (40, 25), que só iguala vy no instante médio t = 0,5 s). Já a aceleração a(t) = (0, −10) é CONSTANTE, por isso a aceleração média em qualquer intervalo sempre vale exatamente (0, −10)!",
    };
  }
  if (q.includes("sombra") || q.includes("plano") || q.includes("vetor") || q.includes("2d")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "No movimento plano 2D, imagine duas fileiras de lanternas projetando sombras independentes nos eixos X e Y: o movimento 2D é simplesmente a combinação de dois movimentos 1D simultâneos! O vetor posição é r(t) = (x(t), y(t)), o deslocamento é Δr = r_f − r_i, e a velocidade instantânea v = (dx/dt, dy/dt) aponta sempre tangente à trajetória!",
    };
  }
  if (q.includes("integral") || q.includes("trabalho") || q.includes("caminho")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "Para calcular o trabalho W = ∫ F · dr de (0,0) até (1,1) ao longo de uma curva y = g(x), faça dy = g'(x) dx e substitua na integral ∫ (Fx dx + Fy dy) de x = 0 até 1! Por exemplo, com F = (2y, −x) em y = x², temos dy = 2x dx e W = ∫₀¹ [2x² − x(2x)] dx = 0. Fique atento: só faz sentido se o caminho realmente passar por (0,0) e (1,1)!",
    };
  }
  if (q.includes("p1") || q.includes("p2") || q.includes("newton") || q.includes("colis") || q.includes("momento")) {
    return {
      professor: "monge",
      source: "local-physics",
      answer:
        "Na aba 'Listas P1 & P2 (33 Q)' você encontra todas as 18 questões da Lista P1 (cinemática vetorial 2D, corrente de 4 elos, pintor/roldana, rampa, vasilha semiesférica, pêndulo, canhão-de-mola e integrais de trabalho) e as 15 questões da Lista P2 (pêndulo balístico, colisões 1D/2D, centro de massa, estática da escada/barra e momento de inércia/Steiner) resolvidas passo a passo!",
    };
  }

  return {
    professor: "monge",
    source: "local-physics",
    answer:
      "Estou no modo Física Teórica 1 (UERJ)! Posso te explicar desde a Aula 1 (movimento, posição, Usain Bolt nos 100m, Δt → 0), até o método bem mastigado de derivação (x = c·tⁿ ⇒ v = c·n·tⁿ⁻¹), aceleração a = dv/dt, sombras no movimento plano 2D, o exercício Top 10 da lousa e qualquer questão das Listas P1 e P2!",
  };
}

const NO_STORE = { "Cache-Control": "no-store" };
const META_START = "<<<EXATAS_META>>>";
const META_END = "<<<END_META>>>";

function buildContextualFallback(
  subject: "gd" | "calc1" | "fis1",
  question: string,
  contextPoints?: ContextPoint[],
  ctx?: TutorContextPacket
): TutorApiResponse & { actions?: TutorAction[] } {
  const base =
    subject === "fis1"
      ? buildLocalPhysicsResponse(question)
      : subject === "calc1"
        ? buildLocalCalcResponse(question)
        : buildLocalDirectorResponse(question, contextPoints);

  const actions: TutorAction[] = [];
  if (ctx?.video && ctx.video.episodeScenes.length > 0) {
    const curScene =
      ctx.video.episodeScenes[ctx.video.sceneIndex] ?? ctx.video.episodeScenes[0];
    const qLower = question.toLowerCase();
    if (
      qLower.includes("esta parte") ||
      qLower.includes("não entendi") ||
      qLower.includes("nao entendi") ||
      qLower.includes("outra forma") ||
      qLower.includes("passo anterior")
    ) {
      const targetScene =
        qLower.includes("passo anterior") && ctx.video.sceneIndex > 0
          ? ctx.video.episodeScenes[ctx.video.sceneIndex - 1]
          : curScene;
      const mins = Math.floor(targetScene.startSec / 60);
      const secs = Math.floor(targetScene.startSec % 60);
      const clock = `${mins}:${secs < 10 ? "0" : ""}${secs}`;
      actions.push({
        type: "jump_video_time",
        playerId: ctx.video.playerId,
        episodeId: ctx.video.episodeId,
        timeSec: Math.round(targetScene.startSec),
        label: `Rever ${clock} — ${targetScene.label.slice(0, 34)}`,
      });
      return {
        ...base,
        answer: `Sobre "${curScene.label}" em ${ctx.video.episodeTitle}: ${base.answer}`,
        actions,
      };
    }
  }

  return { ...base, actions };
}

function buildSystemInstruction(
  subject: "gd" | "calc1" | "fis1",
  groundedContext: string,
  pointsDesc: string
): string {
  const roleBase =
    subject === "fis1"
      ? `Você é o Professor IA de Física Teórica e Experimental I da UERJ (ExatasLab).
Domine com clareza: Cinemática (referencial, Usain Bolt 100m, limite Δt → 0), Triângulo de Pascal e Regra da Potência (x = c·tⁿ ⇒ v = c·n·tⁿ⁻¹), Aceleração a = dv/dt, Movimento Plano 2D por sombras r(t)=(x(t),y(t)), exercício Top 10 r(t)=(40t, -5t²+30t), e Listas P1 e P2.`
      : subject === "calc1"
        ? `Você é o Professor IA de Cálculo I e Pré-Cálculo da UERJ (ExatasLab · Stewart & Guidorizzi · Prof. Mateus Spezia).
Domine com clareza: Conjuntos ℕ⊂ℤ⊂ℚ⊂ℝ, Intervalos, Inequações, Domínio Natural, Raízes, Lista 1 (Q01–Q18), Limites (0/0, continuidade, TVI), Derivadas (definição, regra da potência, cadeia, tangente) e Integrais.`
        : `Você é o Prof. Monge, Professor IA de Geometria Descritiva da UERJ (ExatasLab) com controle ao vivo do Laboratório 3D + Épura 2D.
Convenção brasileira (Z-Up): (A)(abscissa; afastamento; cota) = (x; y; z). Projeção horizontal A em π, vertical A' em π'. No rebatimento (90° horário), cota + sobe (A') e afastamento + DESCE (A). Em Three.js/Unity (Y-Up), equivale a Vector3(x, z, y). Pontos na prancheta: ${pointsDesc || "nenhum"}.`;

  const actionGuide =
    subject === "gd"
      ? `Se (e somente se) for realmente útil destacar no Lab 3D ou pular para um capítulo verificado da aula, adicione NO FINAL da resposta (nunca antes!) exatamente este bloco:
${META_START}{"director":{"presetId":"uerj-ex1|uerj-ex2|four-diedros|bisectors|special-planes","foldAngle":0,"spotlight":{"target":"lt|abscissa|afastamento|cota|point_space|origin|coincident|line","pointLabel":"A","caption":"Rótulo curto"}},"actions":[{"type":"jump_video_time","playerId":"gd_motion","episodeId":"...","timeSec":12,"label":"Ir para 0:12"}]}${META_END}`
      : subject === "calc1"
        ? `Se (e somente se) for útil abrir o Lab de Funções ou pular para um capítulo verificado da aula, adicione NO FINAL da resposta:
${META_START}{"actions":[{"type":"open_calc_lab","label":"Abrir no Lab de Funções","presetId":"u2-secant-tangent"},{"type":"jump_video_time","playerId":"calc_list","episodeId":"...","timeSec":12,"label":"Ir para 0:12"}]}${META_END}`
        : `Se (e somente se) for útil abrir o Lab de Física ou pular para um capítulo verificado da aula, adicione NO FINAL da resposta:
${META_START}{"actions":[{"type":"open_physics_lab","label":"Abrir no Lab de Física","state":{"subMode":"bolt","boltTime":2.88}},{"type":"jump_video_time","playerId":"fis_motion","episodeId":"...","timeSec":12,"label":"Ir para 0:12"}]}${META_END}`;

  return `${roleBase}

REGRAS PEDAGÓGICAS OBRIGATÓRIAS:
1. Responda em português do Brasil caloroso, direto e extremamente didático (3 a 6 frases bem estruturadas, fáceis de ouvir em voz alta).
2. Conecte sua explicação diretamente ao que o aluno está vendo na tela agora, quando houver contexto.
3. NUNCA invente timestamps, capítulos, fórmulas ou presets que não existam no contexto fornecido.
4. Escreva expressões matemáticas de forma legível (ex.: f'(x) = 2x, x² + 1, Δt → 0), sem blocos LaTeX complexos desnecessários.
5. ${actionGuide}

${groundedContext}`;
}

function visibleTextBeforeMeta(text: string): string {
  const start = text.indexOf(META_START);
  if (start >= 0) return text.slice(0, start);
  for (let length = META_START.length - 1; length > 0; length--) {
    if (text.endsWith(META_START.slice(0, length))) return text.slice(0, -length);
  }
  return text;
}

function parseTrailingMeta(
  fullText: string,
  subject: "gd" | "calc1" | "fis1"
): { cleanText: string; actions: TutorAction[]; director?: TutorDirectorCommand } {
  const startIdx = fullText.indexOf(META_START);
  if (startIdx === -1) {
    return { cleanText: visibleTextBeforeMeta(fullText).trim(), actions: [] };
  }
  const cleanText = fullText.slice(0, startIdx).trim();
  const afterStart = fullText.slice(startIdx + META_START.length);
  const endIdx = afterStart.indexOf(META_END);
  const jsonSlice = (endIdx >= 0 ? afterStart.slice(0, endIdx) : afterStart).trim();

  try {
    const parsed = JSON.parse(jsonSlice) as {
      actions?: unknown;
      director?: unknown;
    };
    const validated = validateTutorActions(parsed.actions, parsed.director, subject);
    return {
      cleanText,
      actions: validated.actions,
      director: validated.director,
    };
  } catch {
    return { cleanText, actions: [] };
  }
}

function sseEncode(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function POST(req: NextRequest) {
  let subject: "gd" | "calc1" | "fis1" = "gd";
  let question = "";
  let contextPoints: ContextPoint[] | undefined;
  let tutorContext: TutorContextPacket | undefined;

  const user = await getAuthenticatedUser(req).catch(() => undefined);
  if (user === undefined) {
    return NextResponse.json({ error: "Sessão indisponível." }, { status: 503, headers: NO_STORE });
  }
  try {
    if (!user) {
      return NextResponse.json(
        { error: "Autenticação necessária." },
        { status: 401, headers: NO_STORE }
      );
    }

    const rl = checkRateLimit(`tutor:${user.id}`, 30, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Limite temporário atingido. Aguarde ${rl.retryAfterSec}s.`,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(rl.retryAfterSec) },
        }
      );
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > 32 * 1024) {
      return NextResponse.json(
        { error: "Payload excede o limite permitido." },
        { status: 413, headers: NO_STORE }
      );
    }
    let rawBody: unknown = null;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      rawBody = null;
    }
    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      return NextResponse.json({ error: "JSON inválido." }, { status: 400, headers: NO_STORE });
    }
    const body = rawBody as {
      question?: unknown;
      subject?: unknown;
      contextPoints?: unknown;
      history?: unknown;
      earlierSummary?: unknown;
      context?: unknown;
      stream?: unknown;
    };

    question =
      typeof body.question === "string" ? body.question.trim().slice(0, 800) : "";
    subject =
      body.subject === "fis1"
        ? "fis1"
        : body.subject === "calc1"
          ? "calc1"
          : "gd";

    if (!question) {
      return NextResponse.json(
        { error: "Pergunta vazia" },
        { status: 400, headers: NO_STORE }
      );
    }

    if (Array.isArray(body.contextPoints)) {
      contextPoints = body.contextPoints
        .slice(0, 8)
        .filter(
          (p): p is ContextPoint =>
            Boolean(p) &&
            typeof p === "object" &&
            typeof (p as ContextPoint).label === "string" &&
            typeof (p as ContextPoint).x === "number" &&
            typeof (p as ContextPoint).y === "number" &&
            typeof (p as ContextPoint).z === "number" &&
            Number.isFinite((p as ContextPoint).x) &&
            Number.isFinite((p as ContextPoint).y) &&
            Number.isFinite((p as ContextPoint).z)
        )
        .map((p) => ({
          label: p.label.trim().slice(0, 3),
          x: clampCoord(p.x),
          y: clampCoord(p.y),
          z: clampCoord(p.z),
        }));
    }

    tutorContext = sanitizeTutorContext(body.context, subject);

    const historyItems: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
    if (Array.isArray(body.history)) {
      for (const h of body.history.slice(-6)) {
        if (!h || typeof h !== "object") continue;
        const entry = h as { role?: unknown; text?: unknown };
        if (typeof entry.text !== "string" || !entry.text.trim()) continue;
        historyItems.push({
          role: entry.role === "tutor" || entry.role === "model" ? "model" : "user",
          parts: [{ text: entry.text.trim().slice(0, 600) }],
        });
      }
    }

    const earlierSummary =
      typeof body.earlierSummary === "string"
        ? body.earlierSummary.trim().slice(0, 300)
        : "";
    if (earlierSummary) {
      historyItems.unshift({
        role: "user",
        parts: [{ text: `Resumo das dúvidas anteriores desta sessão: ${earlierSummary}` }],
      });
    }

    const wantStream =
      body.stream === true ||
      (body.stream !== false &&
        (req.headers.get("accept") ?? "").includes("text/event-stream"));
    if (subject === "fis1" && tutorContext?.exercise?.exam) {
      const answer = "Durante o simulado, navegue entre as questões e registre seu raciocínio no rascunho. Após entregar, abra a revisão para discutir as respostas.";
      const meta = { professor: "monge", source: "fis1-simulado", actions: [] };
      if (!wantStream) return NextResponse.json({ answer, ...meta }, { headers: NO_STORE });
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(sseEncode("delta", { text: answer }));
          controller.enqueue(sseEncode("meta", meta));
          controller.enqueue(sseEncode("done", {}));
          controller.close();
        },
      });
      return new Response(stream, { headers: { ...NO_STORE, "Content-Type": "text/event-stream" } });
    }

    // Server-managed Gemini credentials only (never accept client-supplied API keys)
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();

    const releaseSlot = acquireConcurrencySlot(`tutor-inflight:${user.id}`, 2);
    if (!releaseSlot) {
      return NextResponse.json(
        { error: "Muitas perguntas simultâneas. Aguarde a resposta atual." },
        { status: 429, headers: { ...NO_STORE, "Retry-After": "2" } }
      );
    }

    const pointsDesc = (contextPoints ?? [])
      .map((p) => formatPointCoords(p.label, p.x, p.y, p.z))
      .join(", ");
    const groundedContext = buildGroundedPromptContext(tutorContext);
    const systemText = buildSystemInstruction(subject, groundedContext, pointsDesc);

    const contents = [
      ...historyItems,
      { role: "user" as const, parts: [{ text: question }] },
    ];

    if (wantStream) {
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            const emitFallback = () => {
              const fb = buildContextualFallback(
                subject,
                question,
                contextPoints,
                tutorContext
              );
              controller.enqueue(sseEncode("delta", { text: fb.answer }));
              controller.enqueue(
                sseEncode("meta", {
                  professor: fb.professor,
                  source: fb.source,
                  director: subject === "gd" ? fb.director : undefined,
                  actions: fb.actions ?? [],
                })
              );
              controller.enqueue(sseEncode("done", {}));
              controller.close();
            };

            if (!apiKey) {
              emitFallback();
              return;
            }

          let succeeded = false;

          for (const model of ["gemini-3.8-flash", "gemini-3.7-flash"]) {
            const timeoutSignal = AbortSignal.timeout(24_000);
            const signal =
              typeof AbortSignal.any === "function"
                ? AbortSignal.any([req.signal, timeoutSignal])
                : timeoutSignal;

            let res: Response;
            try {
              res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey,
                  },
                  signal,
                  body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemText }] },
                    contents,
                    generationConfig: {
                      maxOutputTokens: 700,
                      temperature: 0.45,
                    },
                  }),
                }
              );
            } catch {
              if (req.signal.aborted) {
                controller.close();
                return;
              }
              continue;
            }

            if (!res.ok || !res.body) {
              if (
                res.status === 400 ||
                res.status === 401 ||
                res.status === 402 ||
                res.status === 403 ||
                res.status === 429
              ) {
                break;
              }
              continue;
            }

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let sseBuf = "";
            let fullRaw = "";
            let emittedLen = 0;
            let metaStarted = false;
            let streamErrored = false;

            try {
              while (true) {
                const { done, value } = await reader.read();
                sseBuf += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
                const lines = sseBuf.split(/\r?\n/);
                sseBuf = lines.pop() ?? "";

                for (const line of lines) {
                  if (!line.startsWith("data:")) continue;
                  const payload = line.slice(5).trim();
                  if (!payload || payload === "[DONE]") continue;
                  try {
                    const chunkJson = JSON.parse(payload) as {
                      candidates?: Array<{
                        content?: { parts?: Array<{ text?: string }> };
                      }>;
                    };
                    const deltaText =
                      chunkJson.candidates?.[0]?.content?.parts
                        ?.map((p) => p.text ?? "")
                        .join("") ?? "";
                    if (!deltaText) continue;

                    fullRaw += deltaText;
                    if (metaStarted) continue;

                    const metaIdx = fullRaw.indexOf(META_START);
                    if (metaIdx !== -1) {
                      const before = fullRaw.slice(emittedLen, metaIdx);
                      if (before) {
                        controller.enqueue(sseEncode("delta", { text: before }));
                        emittedLen = metaIdx;
                      }
                      metaStarted = true;
                    } else {
                      // Hold back up to META_START.length - 1 chars in case delimiter splits across chunks
                      const safeEnd = Math.max(
                        emittedLen,
                        fullRaw.length - (META_START.length - 1)
                      );
                      if (safeEnd > emittedLen) {
                        controller.enqueue(
                          sseEncode("delta", {
                            text: fullRaw.slice(emittedLen, safeEnd),
                          })
                        );
                        emittedLen = safeEnd;
                      }
                    }
                  } catch {
                    // ignore partial SSE JSON line
                  }
                }
                if (done) break;
              }
            } catch {
              streamErrored = true;
              if (req.signal.aborted) {
                controller.close();
                return;
              }
            }

            const parsed = parseTrailingMeta(fullRaw, subject);
            const visibleText = visibleTextBeforeMeta(fullRaw);
            if (parsed.cleanText && (!streamErrored || emittedLen > 0)) {
              if (visibleText.length > emittedLen) {
                controller.enqueue(
                  sseEncode("delta", {
                    text: visibleText.slice(emittedLen),
                  })
                );
              }
              controller.enqueue(
                sseEncode("meta", {
                  professor: "monge",
                  source: model,
                  director: parsed.director,
                  actions: parsed.actions,
                })
              );
              controller.enqueue(sseEncode("done", {}));
              controller.close();
              succeeded = true;
              break;
            }
          }

            if (!succeeded) {
              emitFallback();
            }
          } finally {
            releaseSlot();
          }
        },
        cancel() {
          releaseSlot();
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-store, no-transform",
          Connection: "keep-alive",
        },
      });
    }

    try {
      // Non-streaming JSON mode (backwards compatible)
      if (apiKey) {
      for (const model of ["gemini-3.8-flash", "gemini-3.7-flash"]) {
        const timeoutSignal = AbortSignal.timeout(20_000);
        const signal =
          typeof AbortSignal.any === "function"
            ? AbortSignal.any([req.signal, timeoutSignal])
            : timeoutSignal;

        let res: Response;
        try {
          res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
              },
              signal,
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemText }] },
                contents,
                generationConfig: {
                  maxOutputTokens: 700,
                  temperature: 0.45,
                },
              }),
            }
          );
        } catch {
          continue;
        }

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const raw = data.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? "")
            .join("")
            .trim();
          if (raw) {
            const parsed = parseTrailingMeta(raw, subject);
            if (parsed.cleanText) {
              return NextResponse.json(
                {
                  answer: parsed.cleanText,
                  professor: "monge",
                  director: parsed.director,
                  actions: parsed.actions,
                  source: model,
                },
                { headers: NO_STORE }
              );
            }
          }
        } else if (
          res.status === 400 ||
          res.status === 401 ||
          res.status === 402 ||
          res.status === 403 ||
          res.status === 429
        ) {
          break;
        }
      }
    }

      return NextResponse.json(
        buildContextualFallback(subject, question, contextPoints, tutorContext),
        { headers: NO_STORE }
      );
    } finally {
      releaseSlot();
    }
  } catch {
    return NextResponse.json(
      buildContextualFallback(subject, question || "resumo", contextPoints),
      { headers: NO_STORE }
    );
  }
}
