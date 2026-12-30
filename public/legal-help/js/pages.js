// The 53 English pages of LawHelpNewMexico.org, as its public feed listed them on December 30, 2026.
// Titles, part titles and dates are LawHelp's. Every sentence under "say" is our own short summary, not LawHelp's text.
export const READ_ON = '2026-12-30';
export const TOPICS = {
  237: ["Housing & Tenants' Rights", 'Vivienda y derechos de los inquilinos'],
  236: ['Family Law, Custody and Guardianship', 'Familia, custodia y tutela'],
  239: ['Debt, Taxes and Assets', 'Deudas, impuestos y bienes'],
  840: ["Employment, Workers' Rights & Safety", 'Empleo y derechos de los trabajadores'],
  838: ['Food & Cash Assistance Programs', 'Ayuda para comida y dinero en efectivo'],
  238: ['Healthcare', 'Cuidado de la salud'],
  241: ['Disability Rights', 'Derechos de las personas con discapacidad'],
  242: ['Veterans', 'Veteranos'],
  243: ['Wills, Probate, Estate Planning, POAs', 'Testamentos, herencias y poderes'],
  815: ['Legal Terms, Courts & New Mexico Law', 'Cortes y leyes de Nuevo México'],
  823: ['Poverty and Civil Legal Service Programs', 'Programas de ayuda legal'],
  970: ['Immigration', 'Inmigración'],
  240: ['Indian Child Welfare Act', 'Ley de bienestar de los niños indígenas'],
};
const COURT = 'https://selfrepresentation.nmcourts.gov/';
export const FORMS = {
  tenant: [COURT + 'landlord-tenant/', 'Landlord and tenant: guide and eviction flowchart of the New Mexico courts', 'Arrendador e inquilino: guía de las cortes de Nuevo México'],
  divorce: [COURT + 'divorce/', 'Divorce: forms and packets of the New Mexico courts', 'Divorcio: formularios de las cortes de Nuevo México'],
  kin: [COURT + 'kinship-guardianship/', 'Kinship guardianship: forms of the New Mexico courts', 'Tutela por parentesco: formularios de las cortes de Nuevo México'],
  probate: [COURT + 'sample-page/probate/', 'Probate: guide of the New Mexico courts', 'Sucesiones: guía de las cortes de Nuevo México'],
  library: ['https://nmcourts.gov/forms-library/', 'Forms library of the New Mexico courts', 'Biblioteca de formularios de las cortes de Nuevo México'],
  name: [COURT + 'sample-page/name-change/', 'Name change: guide of the New Mexico courts', 'Cambio de nombre: guía de las cortes de Nuevo México'],
};
// id, topic, date of the last change, title, concepts with weight 1 to 3, parts [LawHelp part title, concepts it answers, English, Spanish], court form
const P = (id, topic, date, title, es, c, say = [], form = '', gap = null) => ({ id, topic, date, title, es, c, say, form, gap });
export const PAGES = [
  P(812, 237, '2023-03-08', 'Tenants Rights about Evictions', 'Derechos de los inquilinos en un desalojo', { evict: 3, lockout: 3, landlord: 2, rent: 2, utilities: 3, notice: 3, repairs: 1, court: 1 }, [
    ['What is a 3-Day-Notice of Non-Payment of Rent?', 'notice rent evict', 'A 3-day notice for unpaid rent asks for the rent and the late fees within 3 days. It does not mean that you must be out in 3 days. Only a court can order an eviction.', 'El aviso de 3 días por falta de pago pide la renta y los recargos en 3 días. No significa que usted deba irse en 3 días. Solo una corte puede ordenar un desalojo.'],
    ['What happens when the landlord files the eviction action in court?', 'court evict', 'The court papers name the day of the hearing, and no other notice of that day follows. The hearing is usually 7 to 10 business days after you get the papers. If you miss it, the judge can decide without you.', 'Los papeles de la corte dicen el día de la audiencia, y no llega otro aviso. La audiencia suele ser de 7 a 10 días hábiles después de recibirlos. Si usted falta, el juez puede decidir sin usted.'],
    ['Illegal Lock-outs', 'lockout utilities', 'Without a court order, a landlord may not change the locks, block the door, take your things, or cut off power or water to make you leave.', 'Sin una orden de la corte, el arrendador no puede cambiar la cerradura, bloquear la puerta, llevarse sus cosas ni cortarle la luz o el agua para que se vaya.'],
    ['Retaliatory evictions', 'repairs', 'A landlord who tries to evict you within six months after you asked for repairs may be acting against the law.', 'El arrendador que intenta desalojarle en los seis meses después de que usted pidió reparaciones puede estar actuando contra la ley.'],
  ], 'tenant'),
  P(813, 237, '2023-03-08', 'Appeal an Eviction order', 'Apelar una orden de desalojo', { appeal: 3, evict: 2.4, court: 1.5, landlord: 1, rent: 1 }, [
    ['What are the deadlines?', 'appeal evict', 'The appeal must be filed within 15 days of the judgment. To stay in the home meanwhile, it must be filed before the date set for moving you out.', 'La apelación se presenta dentro de los 15 días después de la sentencia. Para quedarse en la casa mientras tanto, se presenta antes de la fecha fijada para sacarle.'],
    ['Do I have keep paying rent?', 'rent', 'Yes, if you want to stay during the appeal. A first payment is due within 5 days after you file. The page advises keeping a receipt for every payment.', 'Sí, si quiere quedarse durante la apelación. El primer pago vence dentro de los 5 días después de presentarla. La página aconseja guardar un recibo de cada pago.'],
    ['What does it cost to file an appeal?', 'fees', 'There is a filing fee. People who cannot pay it can ask the court to waive it.', 'Hay una cuota de presentación. Quien no puede pagarla puede pedir a la corte que se la perdone.'],
  ], 'tenant', ['The part on the Bernalillo County Metropolitan Court is not finished on LawHelp.', 'En LawHelp falta terminar la parte sobre la Corte Metropolitana del Condado de Bernalillo.']),
  P(985, 237, '2023-02-15', 'Notices Landlords are required to give Tenants', 'Avisos que el arrendador debe dar a los inquilinos', { notice: 3, landlord: 1.4, evict: 1.6, rent: 1.2 }, [
    ['30-Day-Notice to Terminate (or 30-Day-Notice to Quit)', 'notice evict', 'A landlord or a tenant can end the rental with a notice 30 days before the next rent is due.', 'El arrendador o el inquilino puede terminar el alquiler con un aviso 30 días antes de la próxima renta.'],
    ['7-Day-Notice of Noncompliance With Rental Agreement', 'notice', 'This notice names a problem with the home or the lease and gives you 7 days to fix it.', 'Este aviso señala un problema con la vivienda o el contrato y le da 7 días para corregirlo.'],
  ], 'tenant'),
  P(890, 237, '2023-07-25', 'Return of Security (Damage) Deposits', 'Devolución del depósito', { deposit: 3, landlord: 1.5, rent: 1, moved: 1.5 }, [
    ['When should the damage deposit be returned?', 'deposit', 'Within 30 days after you move out, the landlord must send a list of deductions and the rest of the money. Without that list, the whole deposit is due back to you.', 'Dentro de los 30 días después de que usted se muda, el arrendador debe enviar una lista de descuentos y el resto del dinero. Sin esa lista, le debe todo el depósito.'],
    ['What if the landlord still does not return the deposit?', 'deposit', 'The site has a sample letter that asks for the money. If that does not help, a tenant can go to small claims court.', 'El sitio tiene una carta de ejemplo para pedir el dinero. Si no funciona, el inquilino puede ir a la corte de reclamos menores.'],
  ], 'tenant'),
  P(378, 237, '2023-03-08', 'Mobile Home Park Tenants Rights', 'Derechos en un parque de casas móviles', { mobilehome: 3, rent: 1, landlord: 1, evict: 1, notice: 1 }, [
    ['Are there any restrictions on the landlord’s right to raise rent in a mobile home park?', 'rent mobilehome', 'The park must give 60 days’ notice before the rent goes up, and it may do so only if your agreement allows an increase.', 'El parque debe avisar 60 días antes de subir la renta, y solo puede subirla si el contrato lo permite.'],
    ['What is good cause for a landlord to evict a mobile home owner from a park?', 'evict notice', 'A park needs a good reason, such as unpaid rent, to end your stay. A simple 30-day notice is not enough.', 'El parque necesita una buena razón, como la renta sin pagar, para sacarle. Un simple aviso de 30 días no basta.'],
  ], 'tenant'),
  P(375, 237, '2023-03-08', 'Foreclosure', 'Ejecución hipotecaria', { foreclosure: 3, court: 1 }, [
    ['What do I do if I am served with a court summons and a complaint?', 'foreclosure court', 'In New Mexico the lender must go to court first. After you get the court papers, you have 30 days to file an answer.', 'En Nuevo México el prestamista tiene que ir primero a la corte. Después de recibir los papeles, usted tiene 30 días para presentar una respuesta.'],
    ['Where can I get help to stop my foreclosure?', 'foreclosure', 'Housing counselors certified by the federal housing department help for free. The page warns against paying anyone but a New Mexico lawyer to stop a foreclosure.', 'Los consejeros de vivienda certificados por el gobierno federal ayudan gratis. La página advierte que no se pague a nadie, salvo a un abogado de Nuevo México, para detener la ejecución.'],
  ], 'library'),
  P(267, 237, '2023-03-08', 'Housing for People with Disabilities', 'Vivienda para personas con discapacidad', { accommodation: 3, disability: 2, landlord: 1.5, rent: 1, serviceanimal: 1.5 }, [
    ['What is a reasonable housing accommodation?', 'accommodation disability', 'A renter with a disability can ask for a change in rules or services that they need to use their home.', 'Un inquilino con discapacidad puede pedir un cambio en las reglas o los servicios que necesita para usar su vivienda.'],
    ['Does the renter have to prove they need the accommodation?', 'accommodation', 'The landlord may ask for a letter from a doctor, a counselor or a social worker. The landlord may not ask for medical records or what the disability is.', 'El arrendador puede pedir una carta de un médico, un consejero o un trabajador social. No puede pedir su historial médico ni preguntar cuál es la discapacidad.'],
  ]),
  P(959, 237, '2023-03-08', 'Find a place to rent after an eviction', 'Encontrar vivienda después de un desalojo', { afterevict: 3, evict: 1.2, rent: 1, landlord: 1 }, [
    ['Are you trying to rent private housing?', 'afterevict', 'New Mexico has no law that takes an eviction off your record. The page lists ways to look for a home all the same.', 'Nuevo México no tiene una ley que borre un desalojo de su historial. La página da ideas para buscar vivienda de todos modos.'],
    ['Check Your Credit Report', 'afterevict', 'You can get your credit report free of charge and have mistakes corrected.', 'Usted puede pedir su informe de crédito gratis y hacer corregir los errores.'],
  ]),
  P(1006, 237, '2023-03-08', 'Housing Task Force & Illegal Evictions', 'Desalojos ilegales', { lockout: 1, evict: 0.6 }),
  P(1019, 237, '2023-03-10', 'Landlord-Tenant Law in New Mexico', 'Ley de arrendadores e inquilinos', { landlord: 1.4, rent: 1.2, repairs: 1 }),
  P(1120, 237, '2023-09-29', "HUD Tenants' Rights-2023 Government Shutdown", 'Vivienda pública y Sección 8', { voucher: 3 }),
  P(1016, 237, '2025-12-05', "NMLA Renters' Guide", 'Guía para inquilinos', { repairs: 3, landlord: 1.6, rent: 1.4, utilities: 1.4 }, [
    ['Read online or Download', 'repairs landlord', 'A guide of New Mexico Legal Aid on all parts of renting: leases, repairs, notices and deposits.', 'Una guía de New Mexico Legal Aid sobre todo lo que toca al alquiler: contratos, reparaciones, avisos y depósitos.'],
  ], 'tenant'),
  P(245, 236, '2023-02-02', 'Divorce', 'Divorcio', { divorce: 3, spouse: 1.4, child: 0.6, court: 0.6 }, [
    ['Who can get divorced in New Mexico?', 'divorce', 'You can ask for a divorce here after you have lived in New Mexico for at least 6 months.', 'Usted puede pedir el divorcio aquí después de vivir en Nuevo México al menos 6 meses.'],
    ['Can my spouse refuse to divorce me?', 'divorce spouse', 'No. Either one can ask for the divorce, even if the other does not agree.', 'No. Cualquiera de los dos puede pedir el divorcio, aunque el otro no esté de acuerdo.'],
    ['How do I start a divorce?', 'child divorce', 'The court forms are different for couples with children and couples without children.', 'Los formularios de la corte son distintos para parejas con hijos y parejas sin hijos.'],
  ], 'divorce'),
  P(232, 236, '2023-02-02', 'Child Custody & Paternity', 'Custodia y paternidad', { custody: 3, paternity: 3, support: 3, child: 1.2, court: 0.6 }, [
    ['What is paternity?', 'paternity custody', 'Paternity settles who is the legal father. It can be shown by both parents’ agreement, the birth certificate or a DNA test.', 'La paternidad establece quién es el padre legal. Se demuestra con el acuerdo de ambos padres, el acta de nacimiento o una prueba de ADN.'],
    ['How does the court decide the child support amount?', 'support', 'The court uses a formula: the income of both parents, the days that the child spends with each one, day care and health insurance.', 'La corte usa una fórmula: los ingresos de ambos padres, los días que el niño pasa con cada uno, la guardería y el seguro médico.'],
    ['If it’s not safe for the child to be with the other parent…', 'custody', 'If the child is not safe with a parent, the court can order visits with another adult present.', 'Si el niño no está seguro con uno de los padres, la corte puede ordenar visitas con otro adulto presente.'],
    ['Where do I file my court forms?', 'custody court', 'The papers are filed in the county where the child lives.', 'Los papeles se presentan en el condado donde vive el niño.'],
  ], 'library'),
  P(781, 236, '2023-02-02', 'Domestic Abuse, Domestic Violence, Sexual Assault', 'Violencia doméstica y agresión sexual', { abuse: 3, threat: 2.4, spouse: 0.8 }, [
    ['Emergency Orders of Protection', 'abuse threat', 'The police can get an emergency order right away. It lasts 72 hours or until 5 PM on the next business day.', 'La policía puede conseguir una orden de emergencia de inmediato. Dura 72 horas o hasta las 5 PM del siguiente día hábil.'],
    ['Who can ask the Court to issue an Order of Protection?', 'abuse spouse', 'You can ask for an order against a spouse, an ex, a relative or someone you have dated. For stalking or sexual assault, it can be anyone.', 'Usted puede pedir una orden contra su esposo o esposa, su ex, un familiar o alguien con quien ha salido. En casos de acoso o agresión sexual, puede ser contra cualquier persona.'],
    ['What if the definition requirements for a DV Order of Protection is not met?', 'abuse court', 'There is no fee for asking for an order of protection.', 'Pedir una orden de protección no cuesta nada.'],
  ], 'library'),
  P(372, 236, '2023-02-02', 'Child Guardianships & Kinship Caregivers', 'Tutela de niños por familiares', { kin: 3, child: 0.6, school: 0.6, custody: 0.8 }, [
    ['What are the legal tools I need when I\'m taking care of a child of kin?', 'kin school', 'The page names three: a power of attorney from a parent, renewed every 6 months; a caregiver’s affidavit, valid for 1 year; and a guardianship from a court.', 'La página nombra tres: un poder firmado por el padre o la madre, que se renueva cada 6 meses; una declaración de cuidador, válida por 1 año; y una tutela dada por la corte.'],
    ['Need Help?', 'kin', 'A statewide guardianship helpline gives information: 505-244-1101.', 'Una línea estatal de ayuda sobre tutela da información: 505-244-1101.'],
  ], 'kin'),
  P(350, 236, '2023-02-02', 'Grandparents & Children', 'Abuelos y nietos', { grand: 3, custody: 1.2, child: 0.4 }, [
    ['Do grandparents have a right to see their grandchildren?', 'grand custody', 'There is no automatic right. Grandparents can ask the district court for time with a grandchild in some cases.', 'No hay un derecho automático. En algunos casos los abuelos pueden pedir a la corte de distrito tiempo con un nieto.'],
    ['When would a court give grandparents the right to see a grandchild?', 'grand', 'For example when a parent has died, or when the parents have a case about divorce, paternity or custody.', 'Por ejemplo, cuando ha muerto uno de los padres o cuando los padres tienen un caso de divorcio, paternidad o custodia.'],
  ], 'library'),
  P(274, 236, '2023-02-02', 'Child Abuse', 'Maltrato infantil', { childabuse: 3, child: 0.6, abuse: 0.6 }, [
    ['What can someone do if it appears that a child is being neglected or abused?', 'childabuse', 'Anyone can call the police or 855-333-7233 (SAFE) to report that a child is being hurt or neglected.', 'Cualquier persona puede llamar a la policía o al 855-333-7233 (SAFE) para avisar que un niño sufre maltrato o descuido.'],
    ['What happens after CYFD files a petition for temporary custody?', 'childabuse court', 'If the state has taken a child, a judge holds a hearing within ten days. Each parent can have a lawyer, and the court names one for a parent who cannot pay.', 'Si el estado se ha llevado a un niño, un juez hace una audiencia dentro de diez días. Cada padre puede tener un abogado, y la corte nombra uno para quien no puede pagarlo.'],
  ]),
  P(266, 236, '2023-02-02', 'Adult Guardianships', 'Tutela de adultos', { adultguard: 3 }, [
    ['What is an adult guardian?', 'adultguard', 'A judge names a guardian for an adult who cannot make life decisions alone.', 'Un juez nombra un tutor para un adulto que no puede tomar decisiones por sí mismo.'],
    ['What are alternatives to adult guardianships??', 'adultguard', 'There are simpler ways: a power of attorney, a person who receives the benefit checks, or an agreement on who helps with decisions.', 'Hay caminos más sencillos: un poder, una persona que recibe los cheques de beneficios o un acuerdo sobre quién ayuda con las decisiones.'],
  ], 'library'),
  P(384, 239, '2023-01-26', 'Debt Collection', 'Cobro de deudas', { debt: 3, garnish: 2.2, court: 0.8, threat: 0.8 }, [
    ['What collection activities are illegal?', 'debt threat', 'A collector may not call after 9 PM, tell your boss or your family about the debt, threaten you with arrest, or send letters that look like court papers.', 'Un cobrador no puede llamar después de las 9 PM, hablar de la deuda con su jefe o su familia, amenazarle con arresto ni enviar cartas que parecen papeles de la corte.'],
    ['What can happen if a collection agency violates the law?', 'court garnish', 'If you get court papers about a debt, the page says not to miss the deadline, even if you have no lawyer yet.', 'Si recibe papeles de la corte por una deuda, la página dice que no deje pasar la fecha límite, aunque todavía no tenga abogado.'],
    ['How can consumers help stop collection agency abuses?', 'debt', 'You can complain to the federal Consumer Financial Protection Bureau, 855-411-2372.', 'Usted puede quejarse ante la oficina federal de protección al consumidor (CFPB), 855-411-2372.'],
  ]),
  P(379, 239, '2023-01-26', 'Bankruptcy', 'Bancarrota', { bankrupt: 3, garnish: 1.8, debt: 1.6, overwhelm: 3 }, [
    ['What is an automatic stay?', 'garnish bankrupt', 'When a bankruptcy case is filed, collection must stop, and so must deductions from your pay.', 'Cuando se presenta una bancarrota, el cobro debe parar, y también los descuentos de su sueldo.'],
    ['Are there alternatives to bankruptcy?', 'overwhelm debt', 'A payment plan with the lender can be another way. The page warns about costly offers to repair your credit.', 'Un plan de pagos con el acreedor puede ser otro camino. La página advierte sobre ofertas caras para arreglar su crédito.'],
    ['What types of debts does a bankruptcy not resolve?', 'bankrupt', 'Overdue child support, alimony and fines stay, even after a bankruptcy.', 'La manutención atrasada, la pensión y las multas quedan, aun después de una bancarrota.'],
  ]),
  P(382, 239, '2023-01-26', 'Cars', 'Autos', { car: 2, repo: 3, lemon: 3 }, [
    ['Repossession', 'repo', 'A lender can take the car without going to court once payments are late, but without force and without breaking a lock. Your personal things stay yours.', 'El acreedor puede llevarse el carro sin ir a la corte si hay pagos atrasados, pero sin fuerza y sin romper candados. Sus cosas personales siguen siendo suyas.'],
    ['When can a towing company tow away my vehicle without my consent?', 'repo', 'A towing company needs written permission from the police or from the owner of the property.', 'La grúa necesita permiso por escrito de la policía o del dueño del lugar.'],
    ['Can I get my things out of the vehicle while it is at the storage facility?', 'repo', 'You may take your things out of the car free of charge during business hours.', 'Usted puede sacar sus cosas del carro sin costo en horas de oficina.'],
    ['Warranties & Mechanical Problems', 'lemon car', 'A used car must run for at least 15 days or 500 miles. If it breaks down in that time, the dealer must fix it for no more than $25 or take it back.', 'Un carro usado debe funcionar al menos 15 días o 500 millas. Si falla en ese tiempo, el vendedor debe arreglarlo por no más de $25 o aceptarlo de vuelta.'],
  ]),
  P(387, 239, '2023-03-07', 'Taxes', 'Impuestos', { tax: 3 }, [
    ['Who can help with IRS or NMTRD problems', 'tax', 'New Mexico Legal Aid has a clinic for people with low incomes who have a tax problem.', 'New Mexico Legal Aid tiene una clínica para personas de bajos ingresos con problemas de impuestos.'],
    ['What is the Earned Income Tax Credit?', 'tax', 'Working people with low or middle incomes may get this tax credit, even if they owe no tax.', 'Los trabajadores de ingresos bajos o medianos pueden recibir este crédito aunque no deban impuestos.'],
  ]),
  P(996, 239, '2023-03-06', 'Tax Filing Protections for Albuquerque residents', 'Protección al declarar impuestos en Albuquerque', { tax: 1.2 }),
  P(440, 243, '2023-01-26', 'Asset Co-ownership', 'Bienes en copropiedad', { coown: 3, deed: 1.6 }, [
    ['What are the risks of making my child a co-owner of my residence?', 'coown deed', 'If you put a child’s name on your house, the child owns a share from that day on, not only after your death.', 'Si pone el nombre de un hijo en su casa, el hijo es dueño de una parte desde ese día, no solo después de su muerte.'],
  ]),
  P(385, 840, '2023-01-26', 'Minimum Wage', 'Salario mínimo', { wages: 3, overtime: 3, job: 1 }, [
    ['When is an hourly employee eligible for overtime pay?', 'overtime wages', 'After 40 hours in one week, each extra hour is paid at one and a half times the rate. Most farm and seasonal work is left out.', 'Después de 40 horas en una semana, cada hora extra se paga a una vez y media la tarifa. La mayor parte del trabajo agrícola y de temporada queda fuera.'],
    ['What is the minimum hourly wage in New Mexico?', 'wages', 'The page lists the lowest legal pay by city and county. Its numbers are from 2023.', 'La página muestra el salario mínimo por ciudad y condado. Sus cifras son de 2023.'],
  ], '', ['This is the closest page. It does not explain how to claim wages that were not paid.', 'Esta es la página más cercana. No explica cómo reclamar un sueldo que no se pagó.']),
  P(388, 840, '2023-01-26', "Workers' Compensation", 'Compensación para trabajadores', { hurtwork: 3, job: 0.8 }, [
    ['How do I start a claim for workers’ compensation?', 'hurtwork', 'Get care first in an emergency. Tell every doctor that it happened at work, and tell your employer as soon as you can.', 'En una emergencia, busque atención primero. Diga a cada médico que pasó en el trabajo y avise a su empleador lo antes posible.'],
    ['Which employers have to provide workers’ compensation?', 'hurtwork job', 'Most employers with three or more workers must have this insurance. In construction, one worker is almost always enough.', 'La mayoría de los empleadores con tres o más trabajadores debe tener este seguro. En la construcción casi siempre basta un trabajador.'],
  ]),
  P(273, 840, '2023-01-27', 'Vocational Rehabilitation Services', 'Rehabilitación vocacional', { vocrehab: 3, disability: 0.8 }, [
    ['Who is eligible for vocational rehabilitation services?', 'vocrehab', 'This state program is for people whose disability makes it hard to find or keep a job.', 'Este programa del estado es para personas cuya discapacidad les dificulta encontrar o mantener un trabajo.'],
  ]),
  P(971, 840, '2023-02-17', 'Economic Justice Workshop', 'Taller de justicia económica', { business: 3 }),
  P(244, 838, '2023-01-26', 'Food Stamps (SNAP)', 'Estampillas de comida (SNAP)', { snap: 3, denied: 0.8 }, [
    ['What if I do not agree with HSD’s decision about benefits?', 'denied snap', 'You have 90 days to ask in writing for a hearing. To keep your benefits until then, ask within 13 days.', 'Usted tiene 90 días para pedir una audiencia por escrito. Para seguir recibiendo los beneficios mientras tanto, pídala dentro de 13 días.'],
    ['If we do not have any food, do we still have to wait 30 days?', 'snap', 'People with almost no money can get food benefits within 7 days after they apply.', 'Las personas casi sin dinero pueden recibir ayuda para comida dentro de 7 días después de solicitarla.'],
    ['How soon can I get SNAP?', 'snap', 'The office has 30 days to decide. If you hear nothing by then, you can ask for a hearing.', 'La oficina tiene 30 días para decidir. Si no recibe respuesta, puede pedir una audiencia.'],
  ], '', ['One part of this page still describes rules from the time of COVID.', 'Una parte de esta página todavía describe reglas del tiempo del COVID.']),
  P(248, 838, '2023-01-26', 'Temporary Assistance for Needy Families (TANF)', 'Asistencia en efectivo (TANF)', { tanf: 3, denied: 0.8, child: 0.3 }, [
    ['What if ISD denies my application?', 'denied', 'The denial must be in writing and give the reason. You can ask in writing for a hearing at no cost.', 'La negativa debe ser por escrito y dar la razón. Usted puede pedir una audiencia por escrito, sin costo.'],
    ['Is my family eligible for TANF?', 'tanf', 'The program is for families with children and a very low income.', 'El programa es para familias con hijos y con ingresos muy bajos.'],
  ]),
  P(1049, 238, '2023-04-27', 'Medicaid & CHIP Eligibility in 2023', 'Medicaid y CHIP en 2023', { medicaid: 3, denied: 0.8 }, [
    ['What if I am told I am no longer eligible for Medicaid?', 'denied medicaid', 'You can appeal when Medicaid ends. Legal aid offices can help with the appeal.', 'Usted puede apelar cuando termina su Medicaid. Las oficinas de ayuda legal pueden ayudarle con la apelación.'],
    ['What do I need to do?', 'medicaid', 'Keep your address up to date with the state’s Income Support Division, and return the turquoise envelope that it sends.', 'Mantenga su dirección al día con la oficina estatal Income Support Division y devuelva el sobre color turquesa que le envía.'],
  ], '', ['This page is about the check of 2023.', 'Esta página trata de la revisión de 2023.']),
  P(839, 238, '2023-02-06', 'Medicaid', 'Medicaid', { medicaid: 2 }, [
    ['Are Medicaid and Medicare the same?', 'medicaid medicare', 'Medicaid is for people with low incomes. Medicare is for people 65 and older and people with certain disabilities. Some people can have both.', 'Medicaid es para personas de bajos ingresos. Medicare es para personas de 65 años o más y para personas con ciertas discapacidades. Algunas personas pueden tener los dos.'],
  ]),
  P(253, 238, '2023-01-26', 'Medicare', 'Medicare', { medicare: 3, denied: 0.6 }, [
    ['How do I appeal a Medicare decision?', 'medicare denied', 'The letter that says what Medicare paid also explains how to appeal. The page says that more than half of the refused claims are changed.', 'La carta que dice qué pagó Medicare también explica cómo apelar. La página dice que se cambia más de la mitad de los reclamos rechazados.'],
    ['What if a hospital wants me to leave, but I am not well enough to go?', 'medicare', 'You can ask for a written notice. Medicare then pays for at least one more day while your case is checked.', 'Usted puede pedir un aviso por escrito. Medicare paga entonces al menos un día más mientras revisan su caso.'],
  ]),
  P(268, 241, '2023-01-26', 'Children in “Out-of-Home” Mental Health Care', 'Niños en programas de salud mental', { outofhome: 3 }),
  P(270, 241, '2023-01-26', 'Service Animals', 'Animales de servicio', { serviceanimal: 3, disability: 0.6 }, [
    ['Do I have the right to have my Service Animal with me?', 'serviceanimal', 'A trained service animal may go with you into public places, even where pets are not allowed.', 'Un animal de servicio entrenado puede entrar con usted a lugares públicos, aunque no se permitan mascotas.'],
    ['Will I have to prove I have a disability to use my service animal?', 'serviceanimal', 'In a public place, staff may ask only two things: if you need the animal because of a disability, and what it does for you.', 'En un lugar público solo pueden preguntarle dos cosas: si necesita el animal por una discapacidad y qué tarea hace para usted.'],
  ]),
  P(269, 241, '2023-01-26', 'Special Education', 'Educación especial', { specialed: 3, school: 1.4, child: 0.4 }, [
    ['Your Legal Rights', 'specialed', 'After you ask, the school district has 60 days. It must test your child or explain in writing why it will not.', 'Después de su solicitud, el distrito escolar tiene 60 días. Debe evaluar a su hijo o explicar por escrito por qué no lo hará.'],
    ['How to ask for Special Education Services', 'specialed school', 'Ask in a letter, keep a copy and get a receipt. The page has a sample letter.', 'Pídalo en una carta, guarde una copia y pida un recibo. La página tiene una carta de ejemplo.'],
    ['What if I don’t hear from the school by the deadline?', 'specialed', 'If nothing comes within 60 days, Disability Rights New Mexico can help: 505-256-3100.', 'Si no recibe nada en 60 días, Disability Rights New Mexico puede ayudarle: 505-256-3100.'],
  ]),
  P(271, 241, '2023-01-26', 'Transition Services', 'Servicios de transición para jóvenes', { transition: 3 }),
  P(272, 241, '2023-01-26', 'Treatment Guardians', 'Tutores de tratamiento', { treatguard: 3 }),
  P(848, 242, '2023-01-27', 'Legal Help for Veterans from New Mexico Legal Aid', 'Ayuda legal para veteranos', { veteran: 3 }, [
    ['Ask for legal help in any of these areas', 'veteran', 'New Mexico Legal Aid has a team for veterans: benefits, discharge papers, housing, family and debts.', 'New Mexico Legal Aid tiene un equipo para veteranos: beneficios, papeles de baja, vivienda, familia y deudas.'],
    ['How do I apply?', 'veteran', 'The number of its Veterans Unit is 505-814-6719.', 'El número de su Unidad de Veteranos es 505-814-6719.'],
  ]),
  P(249, 242, '2023-01-26', 'VA Home Loans', 'Préstamos de vivienda para veteranos (VA)', { valoan: 3, veteran: 1.2, foreclosure: 1 }, [
    ['Having trouble making your VA loan payments?', 'valoan', 'If you fall behind on a VA home loan, the lender must try to help you keep the home.', 'Si se atrasa en un préstamo de vivienda VA, el prestamista debe tratar de ayudarle a conservar la casa.'],
  ]),
  P(436, 243, '2023-01-26', 'Wills', 'Testamentos', { will: 3 }, [
    ['What happens if I do not have a will when I die?', 'will', 'The law then decides who inherits, in most cases the spouse and the children. It is a myth that the state takes everything.', 'La ley decide entonces quién hereda, casi siempre el cónyuge y los hijos. Es un mito que el estado se queda con todo.'],
    ['What are the requirements for witnessing a will?', 'will', 'A will in your own handwriting without proper witnesses is not valid in New Mexico.', 'Un testamento escrito a mano sin los testigos debidos no es válido en Nuevo México.'],
  ], 'probate'),
  P(435, 243, '2023-01-26', 'Estate Planning', 'Planificación de la herencia', { will: 1.8, deed: 1.2, poa: 1 }, [
    ['What should my estate plan include?', 'will deed', 'A will is only one part. The page names five tools, such as naming who gets a bank account.', 'El testamento es solo una parte. La página nombra cinco herramientas, como decir quién recibe una cuenta de banco.'],
  ], 'probate'),
  P(438, 243, '2023-01-26', 'Transfer on Death Deeds', 'Escritura de transferencia por muerte', { deed: 3, will: 0.8 }, [
    ['What is a transfer on death deed?', 'deed', 'This paper names who gets your house after you die, without a probate case. It has to be recorded with the county.', 'Este documento dice quién recibe su casa cuando usted muera, sin un caso de sucesión. Hay que registrarlo en el condado.'],
    ['Can a transfer on death deed be revoked?', 'deed', 'You can cancel it at any time by recording a new paper.', 'Usted puede cancelarlo en cualquier momento registrando un nuevo documento.'],
  ], 'probate'),
  P(439, 243, '2023-01-26', 'Organize Important Information', 'Ordenar la información importante', { will: 0.5 }),
  P(444, 243, '2023-01-26', 'Financial Power of Attorney', 'Poder financiero', { poa: 3, adultguard: 1 }, [
    ['What is a Financial Power of Attorney?', 'poa', 'With this paper you choose someone you trust to handle your money and property when you cannot.', 'Con este documento usted elige a alguien de confianza para manejar su dinero y sus bienes cuando usted no pueda.'],
    ['Does my agent have authority to act against my wishes?', 'poa', 'Your helper may not act against your wishes, and you can end the power in writing at any time.', 'Su representante no puede actuar contra sus deseos, y usted puede terminar el poder por escrito en cualquier momento.'],
  ]),
  P(830, 815, '2023-01-26', 'Application for Free Process', 'Pedir que no se cobre la cuota de la corte', { fees: 3, court: 0.8 }, [
    ['The application', 'fees', 'If you cannot pay a court fee, you can ask the judge to waive it with a form, the Application for Free Process.', 'Si no puede pagar una cuota de la corte, puede pedir al juez que se la perdone con un formulario, la solicitud de proceso gratuito.'],
  ], 'library'),
  P(826, 815, '2023-01-26', 'Find information about your court case online', 'Buscar su caso de la corte en internet', { courtcase: 3, court: 0.6 }, [
    ['How to find your case', 'courtcase', 'The courts have a free search on the internet. You can look up a case by name or by case number.', 'Las cortes tienen una búsqueda gratuita en internet. Puede buscar un caso por nombre o por número.'],
  ]),
  P(825, 815, '2023-01-26', 'Find New Mexico Law', 'Encontrar las leyes de Nuevo México', { law: 3 }),
  P(816, 815, '2023-01-26', 'New Mexico Courts Official Websites', 'Sitios oficiales de las cortes', { law: 1, courtcase: 1 }),
  P(986, 815, '2023-02-15', 'Legal Dictionary - Legal Terms', 'Diccionario legal', { law: 1.4 }),
  P(824, 823, '2023-03-06', 'Poverty Guidelines', 'Límites de pobreza', { povertyline: 3 }),
  P(389, 240, '2023-01-26', 'Indian Child Welfare Act', 'Ley de bienestar de los niños indígenas', { icwa: 3, childabuse: 0.6 }, [
    ['When does the law protect them?', 'icwa', 'This federal law covers foster care, guardianship, and cases about abuse or neglect. It does not cover custody after a divorce.', 'Esta ley federal cubre el cuidado temporal, la tutela y los casos de maltrato o descuido. No cubre la custodia después de un divorcio.'],
    ['Who decides if a child is a tribal member or eligible for tribal membership?', 'icwa', 'Only the tribe decides if a child is a member.', 'Solo la tribu decide si un niño es miembro.'],
  ]),
];
export const link = p => `https://www.lawhelpnewmexico.org/legal-topics/${p.topic}/legal-issues/${p.id}`;
// Topics that people ask about and for which LawHelp has no page of its own.
export const NO_PAGE = {
  immigration: ['Immigration', 'Inmigración'], criminal: ['A Criminal Case', 'Un caso penal'], namechange: ['Name Change', 'Cambio de nombre'], fired: ['Losing a Job', 'Pérdida del trabajo'],
  socialsecurity: ['Social Security and Disability Payments', 'Seguro Social y pagos por discapacidad'], scam: ['Fraud and Stolen Identity', 'Fraude y robo de identidad'], injury: ['An Accident or Injury', 'Un accidente o una lesión'],
};
