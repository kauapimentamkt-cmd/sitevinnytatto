/* Painel de demonstração: imita o Supabase só na memória do navegador.
   Não conecta em nada; tudo volta ao exemplo quando a página recarrega. */
(() => {
  const dia = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const ha = h => new Date(Date.now() - h * 3600e3).toISOString();
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Math.random().toString(36).slice(2));
  const db = {
    orcamentos: [
      { id: 'p1', criado_em: ha(2), nome: 'Mariana (exemplo)', telefone: '(24) 99999-0001', estilo: 'Fine line', local: 'Costas', tamanho: 30, cor: 'Preto e cinza', tipo: 'Tatuagem nova', ideia: 'Quero uma lótus ornamental descendo pela coluna, bem delicada.', fotos: 1, status: 'novo', notas: '' },
      { id: 'p2', criado_em: ha(20), nome: 'Rafael (exemplo)', telefone: '(24) 99999-0002', estilo: 'Geek / anime', local: 'Panturrilha', tamanho: 25, cor: 'Colorida', tipo: 'Tatuagem nova', ideia: 'Personagem de anime com fundo colorido, no estilo do Vegeta que vi no Instagram.', fotos: 2, status: 'novo', notas: '' },
      { id: 'p3', criado_em: ha(52), nome: 'Juliana (exemplo)', telefone: '(24) 99999-0003', estilo: 'Realismo preto e cinza', local: 'Braço', tamanho: 35, cor: 'Preto e cinza', tipo: 'Fechamento', ideia: 'Fechar o braço com leão, savana e um relógio.', fotos: 1, status: 'respondido', notas: 'Mandei orçamento por WhatsApp. Esperando ela confirmar o sinal.' },
      { id: 'p4', criado_em: ha(130), nome: 'Bruno (exemplo)', telefone: '(24) 99999-0004', estilo: 'Realismo', local: 'Costas', tamanho: 60, cor: 'Colorida', tipo: 'Tatuagem nova', ideia: 'Costas fechadas com samurais e tigre.', fotos: 0, status: 'agendado', notas: 'Projeto em 4 sessões.' }
    ],
    agenda: [
      { id: 'a1', criado_em: ha(100), data: dia(1), hora: '10:00:00', duracao: 4, cliente: 'Bruno (exemplo)', telefone: '(24) 99999-0004', descricao: 'Costas: 2ª sessão, sombreamento do tigre', sinal_pago: true, valor: 'R$ 900', status: 'marcada', orcamento_id: 'p4' },
      { id: 'a2', criado_em: ha(90), data: dia(3), hora: '14:30:00', duracao: 2, cliente: 'Camila (exemplo)', telefone: '(24) 99999-0005', descricao: 'Sol e lua em fine line na coxa', sinal_pago: false, valor: 'R$ 450', status: 'marcada', orcamento_id: null },
      { id: 'a3', criado_em: ha(300), data: dia(-4), hora: '09:30:00', duracao: 3, cliente: 'Diego (exemplo)', telefone: '(24) 99999-0006', descricao: 'Tubarão na panturrilha', sinal_pago: true, valor: 'R$ 700', status: 'concluida', orcamento_id: null },
      { id: 'a4', criado_em: ha(80), data: dia(0), hora: '15:00:00', duracao: 2.5, cliente: 'Larissa (exemplo)', telefone: '(24) 99999-0007', descricao: 'Lótus ornamental na coluna', sinal_pago: true, valor: 'R$ 600', status: 'marcada', orcamento_id: null },
      { id: 'a5', criado_em: ha(70), data: dia(2), hora: '09:30:00', duracao: 1.5, cliente: 'Pedro (exemplo)', telefone: '(24) 99999-0008', descricao: 'Águia no pescoço', sinal_pago: false, valor: 'R$ 350', status: 'marcada', orcamento_id: null },
      { id: 'a6', criado_em: ha(70), data: dia(2), hora: '13:00:00', duracao: 5, cliente: 'Thiago (exemplo)', telefone: '(24) 99999-0009', descricao: 'Fechamento do braço: leão e savana, sessão 3 de 5', sinal_pago: true, valor: 'R$ 1.100', status: 'marcada', orcamento_id: null },
      { id: 'a7', criado_em: ha(60), data: dia(2), hora: '16:00:00', duracao: 1, cliente: 'Ana (exemplo)', telefone: '(24) 99999-0010', descricao: 'Avaliação de cobertura', sinal_pago: false, valor: '', status: 'marcada', orcamento_id: null },
      { id: 'a8', criado_em: ha(50), data: dia(4), hora: '10:00:00', duracao: 3, cliente: 'Lucas (exemplo)', telefone: '(24) 99999-0011', descricao: 'Vegeta colorido na perna', sinal_pago: true, valor: 'R$ 800', status: 'marcada', orcamento_id: null },
      { id: 'a9', criado_em: ha(40), data: dia(5), hora: '08:00:00', duracao: 2, cliente: 'Fernanda (exemplo)', telefone: '(24) 99999-0012', descricao: 'Borboleta no braço', sinal_pago: false, valor: 'R$ 400', status: 'cancelada', orcamento_id: null },
      { id: 'a10', criado_em: ha(30), data: dia(8), hora: '11:00:00', duracao: 4, cliente: 'Bruno (exemplo)', telefone: '(24) 99999-0004', descricao: 'Costas: 3ª sessão, samurais', sinal_pago: true, valor: 'R$ 900', status: 'marcada', orcamento_id: 'p4' },
      { id: 'a11', criado_em: ha(30), data: dia(10), hora: '14:00:00', duracao: 3, cliente: 'Marcos (exemplo)', telefone: '(24) 99999-0013', descricao: 'Escorpião no peito', sinal_pago: false, valor: 'R$ 650', status: 'marcada', orcamento_id: null },
      { id: 'a12', criado_em: ha(500), data: dia(-2), hora: '14:00:00', duracao: 2, cliente: 'Rita (exemplo)', telefone: '(24) 99999-0014', descricao: 'Lírios em fine line', sinal_pago: true, valor: 'R$ 500', status: 'concluida', orcamento_id: null }
    ],
    portfolio: [
      { id: 'f1', criado_em: ha(10), foto: '41-m.webp', estilo: 'Blackwork', local: 'Pescoço', ordem: 0 },
      { id: 'f2', criado_em: ha(11), foto: '39-m.webp', estilo: 'Fine line', local: 'Coxa', ordem: 1 },
      { id: 'f3', criado_em: ha(12), foto: '29-m.webp', estilo: 'Tradicional', local: 'Braço', ordem: 2 }
    ],
    conteudo: [{ id: 1, dados: {"numeros": {"tatuagens": "3.000+", "clientes": "98%"}, "horarios": {"texto": "Segunda a sexta, 9h30 às 20h\nSábado, 8h às 11h30", "nota": "Somente com hora marcada"}, "local": {"texto": "Angra dos Reis, RJ", "nota": "Estacionamento no comércio local"}, "pagamento": {"texto": "Pix, cartão de crédito,\ndébito e dinheiro", "nota": "Em até 6x sem juros"}, "email": "vinny.ink.s23@gmail.com", "orcamento": {"sinal": "R$ 100", "parcelamento": "Até 6x", "agenda": "Janeiro"}, "faq": [{"q": "Dói muito?", "a": "Com as técnicas que uso, a tatuagem incomoda mais do que dói. Os lugares mais sensíveis costumam ser os pés, a costela, a região da clavícula e os dedos."}, {"q": "Vocês usam anestesia?", "a": "Não. Anestesia só pode ser aplicada por profissional de saúde, em ambiente hospitalar, e o uso em tatuagem é proibido pela Anvisa."}, {"q": "Como me preparar para a sessão?", "a": "- Coma antes e, em sessões longas, leve um lanche.\n- Beba bastante água no dia anterior.\n- Hidrate a pele com o creme que você já usa nos 3 dias antes.\n- Durma bem e não beba álcool no dia anterior nem no dia da sessão.\n- Vá com roupa confortável, que deixe o local livre."}, {"q": "Como cuidar da tatuagem depois?", "a": "- Mantenha o filme protetor nas primeiras 4 a 6 horas.\n- Lave com sabonete neutro desde o primeiro dia e mantenha o local fresco e limpo.\n- Use Cicaplast a partir do 7º dia.\n- Não coce nem arranque as casquinhas.\n- Evite frituras e comidas remosas nos primeiros 7 dias.\n- Sol, piscina, mar, rio e cachoeira: evite por 10 a 15 dias. Academia, por 3 dias. Sauna, por 20 dias. Bronzeamento, até cicatrizar por completo."}, {"q": "Quanto tempo leva para cicatrizar?", "a": "De 15 a 25 dias. Se precisar de retoque, ele não é cobrado dentro de 15 a 20 dias."}, {"q": "Posso tatuar gripado, grávida ou tomando remédio?", "a": "Gripado não é recomendado. Grávida não é permitido. Tomando remédio, só com autorização médica."}, {"q": "Vocês fazem desenho a partir de uma foto da internet?", "a": "Sim, a foto entra como referência para criar a sua arte. Artes feitas por inteligência artificial precisam de ajustes para funcionar bem na pele."}, {"q": "Cobrem tatuagem antiga ou mal feita?", "a": "Sim, a partir de uma avaliação pessoalmente."}, {"q": "Fazem tatuagem pequena?", "a": "Fazemos de todos os tamanhos, dentro do limite que a arte escolhida permite."}, {"q": "Dá para dividir uma tatuagem grande em várias sessões?", "a": "É o mais recomendado. Para fazer tudo em um único dia, é cobrado um valor extra pela extensão do trabalho."}, {"q": "Como funcionam o sinal e a remarcação?", "a": "O sinal de R$ 100 reserva a data e é descontado do valor final. Ele não é devolvido em caso de desistência, mas dá para remarcar sem perder o sinal até 1 dia antes. A tolerância de atraso é de 20 minutos. Se faltar sem avisar, entre em contato depois explicando o motivo."}, {"q": "Quando recebo o desenho?", "a": "No dia anterior à sessão, com quantas alterações forem necessárias."}, {"q": "Atende menor de idade? Posso levar acompanhante?", "a": "Não atendemos menores de idade, mesmo com autorização dos pais. Você pode levar um acompanhante."}, {"q": "Tem vale-presente?", "a": "Sim. Chame no WhatsApp para montar o seu."}]}, atualizado_em: ha(1) }]
  };
  const refs = { 'p1/0.jpg': '../../pf/42-m.webp', 'p2/0.jpg': '../../pf/43-m.webp', 'p2/1.jpg': '../../pf/28-m.webp', 'p3/0.jpg': '../../pf/18-m.webp' };
  const fotos = {};
  const copia = x => JSON.parse(JSON.stringify(x));
  const espera = v => new Promise(r => setTimeout(() => r(v), 140));
  const ok = data => espera({ data, error: null });

  function tabela(nome) {
    let op = 'select', corpo = null, volta = false, um = false, talvez = false;
    const filtros = [], ordens = [];
    const run = () => {
      const rows = db[nome] || [], bate = r => filtros.every(([k, v]) => String(r[k]) === String(v));
      let out;
      if (op === 'select') {
        out = rows.filter(bate);
        if (ordens.length) out = [...out].sort((a, b) => { for (const [k, asc] of ordens) { if (a[k] < b[k]) return asc ? -1 : 1; if (a[k] > b[k]) return asc ? 1 : -1; } return 0; });
      } else if (op === 'insert') {
        out = (Array.isArray(corpo) ? corpo : [corpo]).map(x => ({ id: uid(), criado_em: new Date().toISOString(),
          ...(nome === 'portfolio' ? { estilo: '', local: '', ordem: 0 } : {}), ...(nome === 'agenda' ? { status: 'marcada', sinal_pago: false, valor: '', telefone: '', descricao: '', orcamento_id: null } : {}), ...copia(x) }));
        rows.push(...out);
      } else if (op === 'update') {
        out = rows.filter(bate); out.forEach(r => Object.assign(r, copia(corpo)));
      } else if (op === 'delete') {
        out = rows.filter(bate); db[nome] = rows.filter(r => !out.includes(r));
      }
      if (op !== 'select' && !volta) return ok(null);
      out = copia(out);
      if (um) return out.length === 1 ? ok(out[0]) : espera({ data: null, error: { code: 'PGRST116', message: 'Nenhuma linha' } });
      if (talvez) return ok(out[0] || null);
      return ok(out);
    };
    const b = {
      select() { if (op !== 'select') volta = true; return b; },
      insert(x) { op = 'insert'; corpo = x; return b; },
      update(x) { op = 'update'; corpo = x; return b; },
      delete() { op = 'delete'; return b; },
      eq(k, v) { filtros.push([k, v]); return b; },
      order(k, o) { ordens.push([k, !(o && o.ascending === false)]); return b; },
      single() { um = true; return b; },
      maybeSingle() { talvez = true; return b; },
      then(res, rej) { return run().then(res, rej); }
    };
    return b;
  }

  let sessao = { access_token: 'demo', user: { id: 'demo', email: 'Modo demonstração' } };
  const ouvintes = [];
  const cliente = {
    from: tabela,
    rpc: nome => ok(nome === 'e_admin' ? !!sessao : nome === 'cadastro_aberto' ? false : null),
    auth: {
      getSession: () => ok({ session: sessao }),
      signInWithPassword: () => { sessao = { access_token: 'demo', user: { id: 'demo', email: 'Modo demonstração' } }; return ok({ session: sessao, user: sessao.user }); },
      signUp: () => ok({ session: sessao, user: sessao && sessao.user }),
      signOut: () => { sessao = null; ouvintes.forEach(f => f('SIGNED_OUT', null)); return ok(null); },
      resetPasswordForEmail: () => ok({}),
      updateUser: () => ok({ user: sessao && sessao.user }),
      onAuthStateChange: f => { ouvintes.push(f); return { data: { subscription: { unsubscribe() {} } } }; }
    },
    storage: {
      from: balde => ({
        upload: (path, blob) => { fotos[balde + '/' + path] = URL.createObjectURL(blob); return ok({ path }); },
        remove: paths => ok(paths.map(name => ({ name }))),
        getPublicUrl: path => ({ data: { publicUrl: fotos[balde + '/' + path] || '../../pf/' + path } }),
        createSignedUrls: paths => ok(paths.map(p => ({ path: p, signedUrl: fotos[balde + '/' + p] || refs[p] || null, error: null })))
      })
    }
  };
  window.VS_SUPABASE = { url: 'demo', key: 'demo' };
  window.supabase = { createClient: () => cliente };
})();
