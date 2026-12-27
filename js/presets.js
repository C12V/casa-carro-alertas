(function (global) {
  "use strict";

  const CATEGORIES = {
    carro: "Carro",
    casa: "Casa",
    garantias: "Garantias",
    pets: "Pets"
  };

  function addDaysIso(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  const QUICK_TEMPLATES = [
    {
      label: "Troca de óleo",
      titulo: "Troca de óleo e filtro",
      categoria: "carro",
      dias: 120,
      kmDelta: 10000,
      obs: "Verificar nível e especificação do fabricante"
    },
    {
      label: "Filtro ar-condicionado",
      titulo: "Limpeza do ar-condicionado",
      categoria: "casa",
      dias: 25,
      kmDelta: null,
      obs: "Lavar filtros internos e checar dreno"
    },
    {
      label: "Vacina pet",
      titulo: "Reforço de vacina anual",
      categoria: "pets",
      dias: 18,
      kmDelta: null,
      obs: "Levar carteirinha de vacinação"
    },
    {
      label: "Garantia eletro",
      titulo: "Fim da garantia da geladeira",
      categoria: "garantias",
      dias: 45,
      kmDelta: null,
      obs: "Guardar nota fiscal em pasta"
    }
  ];

  function createDefaultItems() {
    return [
      {
        id: "carro-oleo-1",
        titulo: "Troca de óleo do motor",
        categoria: "carro",
        dueDate: addDaysIso(22),
        dueKm: 50000,
        obs: "Óleo sintético 5W30 e filtro"
      },
      {
        id: "casa-caixa-1",
        titulo: "Limpeza da caixa d'água",
        categoria: "casa",
        dueDate: addDaysIso(65),
        dueKm: null,
        obs: "Recomendação semestral"
      },
      {
        id: "pets-vermifugo-1",
        titulo: "Vermífugo do pet",
        categoria: "pets",
        dueDate: addDaysIso(-3),
        dueKm: null,
        obs: "Dose conforme peso atual"
      }
    ];
  }

  global.AlertasPresets = {
    CATEGORIES,
    QUICK_TEMPLATES,
    addDaysIso,
    createDefaultItems
  };
})(window);
