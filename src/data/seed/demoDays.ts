import { DemoDayEvent } from '@/types';

export const demoDays: DemoDayEvent[] = [
  {
    id: 'fitt-forward-2026',
    title: 'FITT Forward 2026 — Demo Day',
    date: '10–11 Sep 2026',
    time: '2-day event',
    location: 'FITT, IIT Delhi',
    description:
      'Two-day FITT Forward demo day where incubated deep-tech startups pitched to venture capital funds, angel networks and corporate partners, followed by one-on-one investor meetings.',
    status: 'COMPLETED',
    cohort: 'FITT Forward 2026',
    startupIds: [],
    investorIds: [],
    pitchLineup: [
      'VoltNexa Energy Systems',
      'KrishiSense Agritech',
      'NeuroLens Diagnostics',
      'AstraGrid Robotics',
      'PureLoop Materials',
      'CipherNest Security',
      'MedSutra Health',
      'AeroPulse Drones',
    ],
    attendingInvestors: 24,
    agenda: [
      {
        day: 1,
        date: 'Thu, 10 Sep 2026',
        theme: 'Energy, AgriTech, Diagnostics & Robotics',
        pitches: [
          {
            startup: 'VoltNexa Energy Systems',
            sector: 'Clean Energy',
            time: '10:30 AM',
            presenter: 'Aditi Sharma, Co-founder & CEO',
            ask: '₹6 Cr Seed',
            summary:
              'Sodium-ion battery packs for two- and three-wheeler fleets, with a 40% lower cell cost than lithium-ion and pilots running with two e-rickshaw operators in Delhi NCR.',
            investors: [
              { investor: 'Rohan Kapur', firm: 'Meridian Climate Capital', interest: 'HIGH', note: 'Asked for cycle-life test data; wants to lead the round if the 1,500-cycle results hold.' },
              { investor: 'Kavita Menon', firm: 'Indus Frontier Capital', interest: 'HIGH', note: 'Keen on the fleet-leasing model; requested unit economics per pack.' },
              { investor: 'Sameer Joshi', firm: 'Banyan Seed Partners', interest: 'MEDIUM', note: 'Interested, but wants to see a signed OEM LoI before committing.' },
              { investor: 'Neeraj Bansal', firm: 'Aarohan Family Office', interest: 'LOW', note: 'Prefers post-revenue companies; will track progress.' },
            ],
            outcome: 'Term-sheet discussion with Meridian Climate Capital; data room shared with Indus Frontier.',
          },
          {
            startup: 'KrishiSense Agritech',
            sector: 'AgriTech',
            time: '11:15 AM',
            presenter: 'Harpreet Gill, Founder',
            ask: '₹3.5 Cr Pre-Seed',
            summary:
              'Low-cost soil-moisture and nutrient sensors with an advisory app in Punjabi and Hindi, already used on 1,200 acres across 6 FPOs.',
            investors: [
              { investor: 'Anjali Rao', firm: 'Ganga Angels Network', interest: 'HIGH', note: 'Strong fit with the network’s rural-impact thesis; scheduled a follow-up call.' },
              { investor: 'Vikas Malhotra', firm: 'Saffron Micro VC', interest: 'MEDIUM', note: 'Wants clarity on subscription retention after the first season.' },
              { investor: 'Rohan Kapur', firm: 'Meridian Climate Capital', interest: 'PASSED', note: 'Outside current fund focus on energy and mobility.' },
            ],
            outcome: 'Ganga Angels Network moving to due diligence; Saffron Micro VC awaiting retention data.',
          },
          {
            startup: 'NeuroLens Diagnostics',
            sector: 'HealthTech',
            time: '2:00 PM',
            presenter: 'Dr. Karthik Iyer, Co-founder & CTO',
            ask: '₹8 Cr Seed',
            summary:
              'AI-assisted retinal imaging for early detection of diabetic retinopathy, deployable on a handheld fundus camera; clinical validation underway at two hospitals.',
            investors: [
              { investor: 'Dr. Meena Pillai', firm: 'Lattice Health Fund', interest: 'HIGH', note: 'Impressed by sensitivity numbers; wants to meet the clinical advisory board.' },
              { investor: 'Arvind Sethi', firm: 'Northstar Deeptech Fund', interest: 'HIGH', note: 'Interested in co-investing alongside a healthcare specialist fund.' },
              { investor: 'Kavita Menon', firm: 'Indus Frontier Capital', interest: 'MEDIUM', note: 'Asked about the CDSCO approval timeline and reimbursement path.' },
              { investor: 'Priyanka Desai', firm: 'Helix Corporate Ventures', interest: 'MEDIUM', note: 'Exploring a distribution partnership through their diagnostics chain.' },
            ],
            outcome: 'Lattice Health Fund and Northstar Deeptech discussing a joint round; pilot conversation opened with Helix.',
          },
          {
            startup: 'AstraGrid Robotics',
            sector: 'Robotics',
            time: '2:45 PM',
            presenter: 'Nikhil Verma, Founder & CEO',
            ask: '₹5 Cr Seed',
            summary:
              'Autonomous solar-panel cleaning robots for utility-scale plants, cutting water use by 90%; deployed across 40 MW at a Rajasthan solar park.',
            investors: [
              { investor: 'Arvind Sethi', firm: 'Northstar Deeptech Fund', interest: 'MEDIUM', note: 'Likes the hardware; wants a clearer path to recurring service revenue.' },
              { investor: 'Rohan Kapur', firm: 'Meridian Climate Capital', interest: 'HIGH', note: 'Sees strong synergy with their renewable portfolio; requested customer references.' },
              { investor: 'Sameer Joshi', firm: 'Banyan Seed Partners', interest: 'LOW', note: 'Concerned about hardware margins at current volumes.' },
            ],
            outcome: 'Meridian Climate Capital conducting reference checks with two solar park operators.',
          },
        ],
      },
      {
        day: 2,
        date: 'Fri, 11 Sep 2026',
        theme: 'Advanced Materials, Cybersecurity, HealthTech & Aerospace',
        pitches: [
          {
            startup: 'PureLoop Materials',
            sector: 'Advanced Materials',
            time: '10:30 AM',
            presenter: 'Sneha Kulkarni, Co-founder & CEO',
            ask: '₹4 Cr Pre-Series A',
            summary:
              'Recycles multilayer plastic packaging into construction-grade composite boards; 300 tonnes processed with offtake from two real-estate developers.',
            investors: [
              { investor: 'Neeraj Bansal', firm: 'Aarohan Family Office', interest: 'HIGH', note: 'Revenue traction met their bar; offered to anchor ₹1.5 Cr.' },
              { investor: 'Kavita Menon', firm: 'Indus Frontier Capital', interest: 'MEDIUM', note: 'Wants to understand feedstock supply contracts and EPR credit revenue.' },
              { investor: 'Priyanka Desai', firm: 'Helix Corporate Ventures', interest: 'HIGH', note: 'Interested in a strategic investment tied to packaging take-back.' },
            ],
            outcome: 'Soft commitment of ₹1.5 Cr from Aarohan Family Office; strategic term sheet under review with Helix.',
          },
          {
            startup: 'CipherNest Security',
            sector: 'Cybersecurity',
            time: '11:15 AM',
            presenter: 'Rahul Bhattacharya, Founder & CEO',
            ask: '₹7 Cr Seed',
            summary:
              'OT security platform that detects anomalies in industrial control systems without agents; live with three manufacturing plants and one power utility.',
            investors: [
              { investor: 'Arvind Sethi', firm: 'Northstar Deeptech Fund', interest: 'HIGH', note: 'Strong conviction on OT security; wants to lead with ₹4 Cr.' },
              { investor: 'Vikas Malhotra', firm: 'Saffron Micro VC', interest: 'MEDIUM', note: 'Asked for the enterprise sales pipeline and average deal size.' },
              { investor: 'Sameer Joshi', firm: 'Banyan Seed Partners', interest: 'HIGH', note: 'Wants to co-invest; offered introductions to two PSU buyers.' },
              { investor: 'Dr. Meena Pillai', firm: 'Lattice Health Fund', interest: 'PASSED', note: 'Outside healthcare focus.' },
            ],
            outcome: 'Northstar Deeptech to lead the round with Banyan Seed Partners co-investing; term sheet expected in October.',
          },
          {
            startup: 'MedSutra Health',
            sector: 'HealthTech',
            time: '2:00 PM',
            presenter: 'Dr. Farah Khan, Co-founder',
            ask: '₹3 Cr Pre-Seed',
            summary:
              'Remote monitoring kit for high-risk pregnancies in tier-3 towns, linking ASHA workers to obstetricians; 2,000 mothers monitored in a state pilot.',
            investors: [
              { investor: 'Dr. Meena Pillai', firm: 'Lattice Health Fund', interest: 'MEDIUM', note: 'Supportive of the mission; wants a sustainable B2G revenue model.' },
              { investor: 'Anjali Rao', firm: 'Ganga Angels Network', interest: 'HIGH', note: 'Several angels keen; proposed a syndicate cheque of ₹1 Cr.' },
              { investor: 'Neeraj Bansal', firm: 'Aarohan Family Office', interest: 'LOW', note: 'Prefers to revisit after the state contract is signed.' },
            ],
            outcome: 'Ganga Angels Network syndicate forming; impact-grant introduction made by FITT.',
          },
          {
            startup: 'AeroPulse Drones',
            sector: 'Aerospace & Drones',
            time: '2:45 PM',
            presenter: 'Captain (Retd.) Vivek Nair, Founder',
            ask: '₹10 Cr Seed',
            summary:
              'Heavy-lift drones for medical and agri logistics in hilly terrain, DGCA type-certified, with 1,800 delivery sorties flown in Uttarakhand.',
            investors: [
              { investor: 'Arvind Sethi', firm: 'Northstar Deeptech Fund', interest: 'MEDIUM', note: 'Interested; wants to see defence and government order visibility.' },
              { investor: 'Rohan Kapur', firm: 'Meridian Climate Capital', interest: 'LOW', note: 'Will follow the round but not lead.' },
              { investor: 'Kavita Menon', firm: 'Indus Frontier Capital', interest: 'HIGH', note: 'Sees a large logistics market; scheduled a site visit to the Dehradun hub.' },
              { investor: 'Priyanka Desai', firm: 'Helix Corporate Ventures', interest: 'MEDIUM', note: 'Exploring medical-supply delivery partnership for their hospital network.' },
            ],
            outcome: 'Indus Frontier Capital site visit scheduled; Northstar awaiting order-book details.',
          },
        ],
      },
    ],
    createdAt: '2026-09-11T18:00:00.000Z',
  },
];
