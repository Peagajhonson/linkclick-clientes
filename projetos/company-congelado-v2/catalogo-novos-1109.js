/* Fotos enviadas pelo PH em 09/11/2026: iPhones, acessórios, perfumes e a prateleira Brand Collection.
   Só o que está na foto ou impresso na caixa. Preço, estoque e versão ficam no atendimento. */
(() => {
  const ph = (img, alt) => ({ img, alt });
  const BC = "25 ml. Disponibilidade no atendimento.";
  const bc = (id, name, img, alt, desc, extra = []) => ({ id, brand: "Brand Collection", name, det: BC, img, alt, photos: [ph(img, alt), ...extra], desc });

  window.CC_NOVOS_1109 = {
    techPatches: [
      { id: "t-iphone", det: "Na foto: azul-claro. Outras cores sob consulta.", img: "n-1109-iphone-azul-claro.webp", alt: "iPhone azul-claro na mão",
        photos: [ph("n-1109-iphone-azul-claro.webp", "iPhone azul-claro na mão"), ph("iphone-duo.webp", "Dois iPhones, azul e azul-claro, na mão")] },
      { id: "t-iphone-pro", det: "Lacrado, na caixa. Versão e armazenamento sob consulta.", img: "n-1109-iphone-pro-prata.webp", alt: "Caixa lacrada de iPhone linha Pro prata na mão",
        photos: [ph("n-1109-iphone-pro-prata.webp", "Caixa lacrada de iPhone linha Pro prata na mão"), ph("iphone-caixa.webp", "iPhone linha Pro fora da caixa")] },
      { id: "t-iphone-cores", img: "n-1109-iphone-pro-quatro-cores.webp", alt: "Quatro caixas lacradas de iPhone linha Pro: vinho, preto, azul e prata",
        photos: [
          ph("n-1109-iphone-pro-quatro-cores.webp", "Quatro caixas lacradas de iPhone linha Pro: vinho, preto, azul e prata"),
          ph("n-1109-iphone-pro-vinho.webp", "Três caixas lacradas de iPhone linha Pro vinho"),
          ph("n-1109-iphone-pro-prata-trio.webp", "Três caixas lacradas de iPhone linha Pro prata"),
          ph("n-1104-iphone-pro-cores.webp", "Outra foto das quatro cores"),
        ] },
      { id: "t-dobravel", img: "n-1109-iphone-duo.webp", alt: "Duas caixas lacradas de iPhone Duo, clara e roxa",
        photos: [ph("n-1109-iphone-duo.webp", "Duas caixas lacradas de iPhone Duo, clara e roxa"), ph("n-1104-dobravel.webp", "Outra foto das duas caixas de iPhone Duo")] },
    ],
    tech: [
      { id: "t-iphone-pro-laranja", name: "iPhone linha Pro · laranja, prata e azul", det: "Na foto: caixas lacradas. Modelo e armazenamento sob consulta.",
        img: "n-1109-iphone-pro-laranja-azul.webp", alt: "Caixas lacradas de iPhone linha Pro laranja, prata e azul",
        desc: "Laranja que aparece. Prata que combina. Azul que fica. Consulte modelo e armazenamento de cada cor." },
      { id: "t-iphone-branco", name: "iPhone · branco", det: "Na foto: três caixas lacradas. Modelo e armazenamento sob consulta.",
        img: "n-1109-iphone-branco.webp", alt: "Três caixas lacradas de iPhone branco na mão",
        desc: "Branco, limpo, lacrado. Consulte modelo e armazenamento com a Company." },
      { id: "t-airpods-max", name: "AirPods Max", det: "Na foto: prata e preto, com AirPods Pro. Versões sob consulta.",
        img: "n-1109-airpods-max-pro.webp", alt: "AirPods Max prata e preto com AirPods Pro e estojo",
        desc: "Som que envolve. AirPods Max em prata e preto, com AirPods Pro ao lado. Consulte cada modelo." },
      { id: "t-carregador", name: "Carregador e cabos", det: "Na foto: fonte USB-C e cabos USB-C e Lightning.",
        img: "n-1109-carregador-cabos.webp", alt: "Fonte USB-C branca com cabos USB-C e Lightning enrolados",
        desc: "Carga para o dia todo. Consulte potência, comprimento do cabo e compatibilidade com o seu aparelho." },
    ],
    scentPhotosAdd: [
      { id: "s-angel", photos: [ph("n-1109-angel-caixas.webp", "Caixas lacradas de loção e creme corporal Angel, de Mugler")] },
    ],
    scent: [
      { id: "s-1million-black", brand: "Rabanne", name: "1 Million Black", det: "Versão e tamanho sob consulta.",
        img: "n-1109-one-million-black.webp", alt: "Frasco e caixas de 1 Million Black, de Rabanne",
        photos: [ph("n-1109-one-million-black.webp", "Frasco e caixas de 1 Million Black, de Rabanne"), ph("n-1109-one-million-black-carro.webp", "Frasco 1 Million Black no banco do carro")],
        desc: "O lingote em preto e dourado. Duas caixas na foto: consulte o volume do seu." },
      { id: "s-invictus-elixir", brand: "Rabanne", name: "Invictus Elixir", det: "Versão e tamanho sob consulta.",
        img: "n-1109-invictus-elixir.webp", alt: "Frasco e três caixas de Invictus Parfum Elixir, de Rabanne",
        desc: "O troféu dourado, versão Elixir. Três caixas na foto: consulte o volume." },
      { id: "s-le-male-elixir", brand: "Jean Paul Gaultier", name: "Le Male Elixir · Elixir Absolu", det: "Versão e tamanho sob consulta.",
        img: "n-1109-le-male-elixir.webp", alt: "Frascos e latas douradas de Le Male Elixir e Le Male Elixir Absolu",
        desc: "Duas versões douradas, lado a lado. Consulte Le Male Elixir e Elixir Absolu com a Company." },
    ],
    brand: [
      bc("bc-trofeus", "Troféus · Nº 214, 423 e 116", "n-1109-bc-trofeus.webp", "Três frascos Brand Collection em forma de troféu na mão",
        "Vencedor (Nº 214), Nº 423 e Winner Inu (Nº 116). Três troféus, escolha o seu.",
        [ph("n-1109-bc-selecao.webp", "Caixas Vencedor e Victory Platinum com outros frascos Brand Collection")]),
      bc("bc-423", "Nº 423 · Victory Extrait", "n-1109-bc-423-victory-extrait.webp", "Frasco troféu preto e dourado Nº 423 com a caixa Victory Extrait",
        "Preto e dourado, em forma de troféu. Frasco e caixa na foto."),
      bc("bc-robos", "Robôs · Nº 427, 296 e 440", "n-1109-bc-robos.webp", "Três frascos Brand Collection em forma de robô na mão",
        "Robotic Intense (Nº 427), Robotic (Nº 296) e Phantasm Elixir (Nº 440)."),
      bc("bc-347", "Nº 347 · Skateboard Heroes", "n-1109-bc-347-skateboard.webp", "Frasco prateado em forma de skate com a caixa Skateboard Heroes",
        "O frasco em forma de skate. Prata do começo ao fim."),
      bc("bc-005", "Nº 005 · Billions", "n-1109-bc-005-billions.webp", "Frasco dourado em forma de lingote com a caixa Billions",
        "O lingote dourado, frasco e caixa."),
      bc("bc-402", "Nº 402 · Erba Pura", "n-1109-bc-402-erba-pura.webp", "Frasco azul-turquesa com tampa dourada e a caixa Nº 402",
        "Turquesa e dourado. Um frasco que chama o olhar."),
      bc("bc-100", "Nº 100 · Untamable", "n-1109-bc-100-untamable.webp", "Frasco azul-escuro Untamable com a caixa",
        "Azul profundo, sem excesso."),
      bc("bc-242", "Nº 242", "n-1109-bc-242.webp", "Frasco azul com relevo e tampa azul, com a caixa Nº 242",
        "Azul com relevo e brasão dourado. Frasco e caixa na foto."),
      bc("bc-407", "Nº 407 · Nexo", "n-1109-bc-407-nexo.webp", "Frasco claro com tampa dourada e a caixa Nº 407",
        "Vidro fosco e tampa dourada. Delicado na mão."),
      bc("bc-325", "Nº 325 · Le Manly Parfum", "n-1109-bc-325-le-manly.webp", "Frasco preto em forma de torso com a lata Le Manly Parfum",
        "O torso em preto fosco, com a lata ao lado."),
      bc("bc-323", "Nº 323 · Le Manly Elixir", "n-1109-bc-323-le-manly-elixir.webp", "Frasco dourado em forma de torso com a lata Le Manly Elixir",
        "O torso em dourado, com a lata listrada."),
      bc("bc-087", "Nº 087 · Olympic", "n-1109-bc-087-olympic.webp", "Frasco redondo dourado Olympic na mão, com a caixa",
        "Redondo, dourado, com asas na caixa."),
      bc("bc-246", "Nº 246", "n-1109-bc-246.webp", "Frasco rosado Nº 246 na mão, com a caixa",
        "Rosado e leve. Frasco e caixa na foto."),
      { ...bc("bc-126", "Nº 126", "n-1109-bc-126-dream.webp", "Frasco preto em forma de salto com a caixa Dream Brand Collection Nº 126",
        "O salto em preto e dourado."), brand: "Dream Brand Collection" },
    ],
    // o card de consulta das miniaturas vai para o fim da prateleira Brand Collection
    brandConsulta: { id: "s-minis", name: "Outro número", det: "Diga o número Brand Collection que você procura.", type: "Outro<br>número" },
  };
})();
