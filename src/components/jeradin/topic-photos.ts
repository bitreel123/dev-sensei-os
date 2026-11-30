import p0 from '@/assets/topic-photos/infectious-0.jpg.asset.json';
import p1 from '@/assets/topic-photos/infectious-1.jpg.asset.json';
import p2 from '@/assets/topic-photos/infectious-2.jpg.asset.json';
import p3 from '@/assets/topic-photos/infectious-3.png.asset.json';
import p4 from '@/assets/topic-photos/infectious-4.jpg.asset.json';
import p5 from '@/assets/topic-photos/infectious-5.jpg.asset.json';
import p6 from '@/assets/topic-photos/oncology-0.jpg.asset.json';
import p7 from '@/assets/topic-photos/oncology-1.jpg.asset.json';
import p8 from '@/assets/topic-photos/oncology-2.jpg.asset.json';
import p9 from '@/assets/topic-photos/oncology-3.jpg.asset.json';
import p10 from '@/assets/topic-photos/oncology-4.jpg.asset.json';
import p11 from '@/assets/topic-photos/oncology-5.jpg.asset.json';
import p12 from '@/assets/topic-photos/neuro-0.png.asset.json';
import p13 from '@/assets/topic-photos/neuro-1.jpg.asset.json';
import p14 from '@/assets/topic-photos/neuro-3.jpg.asset.json';
import p15 from '@/assets/topic-photos/neuro-4.jpg.asset.json';
import p16 from '@/assets/topic-photos/neuro-5.jpg.asset.json';
import p17 from '@/assets/topic-photos/genomics-0.jpg.asset.json';
import p18 from '@/assets/topic-photos/genomics-1.png.asset.json';
import p19 from '@/assets/topic-photos/genomics-2.jpg.asset.json';
import p20 from '@/assets/topic-photos/genomics-4.jpg.asset.json';
import p21 from '@/assets/topic-photos/public-0.jpg.asset.json';
import p22 from '@/assets/topic-photos/public-1.jpg.asset.json';
import p23 from '@/assets/topic-photos/public-2.jpg.asset.json';
import p24 from '@/assets/topic-photos/public-3.jpg.asset.json';
import p25 from '@/assets/topic-photos/public-4.jpg.asset.json';
import p26 from '@/assets/topic-photos/public-5.jpg.asset.json';

// Openly licensed Wikimedia Commons photographs, rotated per post so cards differ.
export type TopicPhoto = { url: string; credit: string };
export const topicPhotos: Record<string, TopicPhoto[]> = {
  'Infectious disease': [
    { url: p0.url, credit: 'Wikimedia Commons · CC BY 2.0' }, // Scanning electron micrograph of a human H9 T cell infected with HIV virus particles
    { url: p1.url, credit: 'Wikimedia Commons · Public domain' }, // Anopheles stephensi
    { url: p2.url, credit: 'Wikimedia Commons · CC BY 4.0' }, // Halanaerobium praevalens GSLᵀ - scanning electron micrograph
    { url: p3.url, credit: 'Wikimedia Commons · CC BY 4.0' }, // Plasmodium knowlesi smears IDC
    { url: p4.url, credit: 'Wikimedia Commons · CC BY 2.0' }, // PCP Vaccination Clinic - 51071549983
    { url: p5.url, credit: 'Wikimedia Commons · CC BY-SA 3.0' }, // Phosphate solubilizing bacteria cultured in petri dish
  ],
  'Oncology': [
    { url: p6.url, credit: 'Wikimedia Commons · Public domain' }, // Breast cancer cell (2)
    { url: p7.url, credit: 'Wikimedia Commons · CC BY 4.0' }, // Histopathology of invasive lobular carcinoma, next to lobular carcinoma in situ
    { url: p8.url, credit: 'Wikimedia Commons · Public domain' }, // Mammogram
    { url: p9.url, credit: 'Wikimedia Commons · Public domain' }, // External beam radiotherapy retinoblastoma nci-vol-1924-300
    { url: p10.url, credit: 'Wikimedia Commons · CC0' }, // Tumor cells and normal tissue of the breast in FISH
    { url: p11.url, credit: 'Wikimedia Commons · Public domain' }, // Pediatric patients receiving chemotherapy
  ],
  'Neuroscience': [
    { url: p12.url, credit: 'Wikimedia Commons · CC BY-SA 4.0' }, // GFP Neurons
    { url: p13.url, credit: 'Wikimedia Commons · CC BY 4.0' }, // CT and MRI scan of the brain with melioidosis
    { url: p14.url, credit: 'Wikimedia Commons · CC0' }, // Neurons (Purkinje cells)
    { url: p15.url, credit: 'Wikimedia Commons · CC BY-SA 3.0' }, // EEG electrode
    { url: p16.url, credit: 'Wikimedia Commons · CC BY 4.0' }, // Hippocampal Neurons, stained
  ],
  'Genomics': [
    { url: p17.url, credit: 'Wikimedia Commons · CC BY-SA 3.0' }, // ABI PRISM 3100 Genetic Analyzer 2
    { url: p18.url, credit: 'Wikimedia Commons · CC0' }, // Human karyotype with bands and sub-bands
    { url: p19.url, credit: 'Wikimedia Commons · CC BY-SA 4.0' }, // GelDoc DNA gel electrophoresis photograph stained with ethidium bromide 01
    { url: p20.url, credit: 'Wikimedia Commons · CC BY-SA 4.0' }, // Thermal cycler for PCR
  ],
  'Public health': [
    { url: p21.url, credit: 'Wikimedia Commons · CC BY 4.0' }, // ’One of the wards in the hospital at Scutari’. Wellcome M0007724 - restoration, cropped
    { url: p22.url, credit: 'Wikimedia Commons · CC0' }, // A group of scientists working in a laboratory Esculab
    { url: p23.url, credit: 'Wikimedia Commons · CC BY-SA 4.0' }, // 2023 Stetoskop
    { url: p24.url, credit: 'Wikimedia Commons · CC BY-SA 4.0' }, // Community health workers, Vila Aparecida Family Health Programme, Pedreira, São Paulo, Brazil, 2000
    { url: p25.url, credit: 'Wikimedia Commons · CC BY 2.0' }, // Checking Blood Sample (9955279835)
    { url: p26.url, credit: 'Wikimedia Commons · Public domain' }, // Barbara McClintock (1902-1992) shown in her laboratory in 1947
  ],
};
