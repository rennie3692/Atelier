import { GarmentAnalysis } from '../types';

export interface SampleDesign {
  id: string;
  name: string;
  subtitle: string;
  imageType: 'croquis_sketch' | 'technical_flat' | 'garment_photo' | 'runway_shot';
  fabricNotes: string;
  thumbnailSvg: string;
  analysis: GarmentAnalysis;
}

// Crisp inline fashion illustration SVG data URLs
const createSketchSvg = (accentColor: string, detailText: string, stylePath: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480" width="320" height="480">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FDFBF7" />
        <stop offset="100%" stop-color="#F4EFEA" />
      </linearGradient>
      <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1A1816" flood-opacity="0.08" />
      </filter>
    </defs>
    <rect width="320" height="480" fill="url(#bg)"/>
    <g stroke="#E8E2DA" stroke-width="0.75" stroke-dasharray="3,3">
      <line x1="160" y1="20" x2="160" y2="460" />
      <line x1="30" y1="120" x2="290" y2="120" />
      <line x1="30" y1="180" x2="290" y2="180" />
      <line x1="30" y1="240" x2="290" y2="240" />
    </g>
    <!-- Croquis Figure & Silhouette -->
    <g filter="url(#shadow)" stroke="#1A1816" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none">
      ${stylePath}
    </g>
    <!-- Atelier Stamp -->
    <rect x="20" y="420" width="280" height="42" rx="4" fill="#FFFFFF" stroke="#E2DDD5" stroke-width="1"/>
    <text x="32" y="438" font-family="serif" font-size="11" font-weight="600" fill="#1A1816" letter-spacing="1.5">ATELIER ARCHIVE</text>
    <text x="32" y="452" font-family="sans-serif" font-size="9" fill="#78716C">${detailText}</text>
    <circle cx="282" cy="441" r="5" fill="${accentColor}"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const SAMPLE_DESIGNS: SampleDesign[] = [
  {
    id: 'sample_ballgown',
    name: 'Couture Basque Strapless Gown',
    subtitle: 'Hand-drawn fashion croquis with basque waist & tiered voluminous skirt',
    imageType: 'croquis_sketch',
    fabricNotes: 'Heavy silk duchess satin (280 GSM) with inner horsehair stiffened hem and multi-layered stiff tulle petticoat foundation.',
    thumbnailSvg: createSketchSvg(
      '#C2410C',
      'CROQUIS SKETCH • BASQUE WAIST',
      `<!-- Head & Neck -->
       <path d="M160 38 C152 38 147 48 147 58 C147 70 154 78 160 80 C166 78 173 70 173 58 C173 48 168 38 160 38 Z" fill="#FBF9F5" stroke="#262626"/>
       <path d="M155 80 L155 105 M165 80 L165 105" stroke="#262626" stroke-width="1.2"/>
       <!-- Sweetheart Strapless Bodice -->
       <path d="M136 116 C144 110 156 112 160 120 C164 112 176 110 184 116 L182 176 L160 196 L138 176 Z" fill="#FFF5ED" stroke="#C2410C" stroke-width="1.8"/>
       <!-- Basque Point Waist Seam -->
       <path d="M138 176 L160 196 L182 176" stroke="#C2410C" stroke-width="2"/>
       <!-- Princess Stylelines (Boning Channels) -->
       <path d="M148 114 L149 184 M172 114 L171 184" stroke="#EA580C" stroke-width="1" stroke-dasharray="2,2"/>
       <!-- Voluminous Gathered Ballgown Skirt -->
       <path d="M138 176 C115 220 85 290 68 400 C110 415 210 415 252 400 C235 290 205 220 182 176" fill="#FFF9F5" stroke="#262626" stroke-width="1.8"/>
       <!-- Tiers & Hemline Flounce with Horsehair Braid -->
       <path d="M85 320 C130 335 190 335 235 320" stroke="#78716C" stroke-width="1.2"/>
       <path d="M68 400 C110 418 210 418 252 400" stroke="#C2410C" stroke-width="2.5"/>
       <!-- Gestural Shading Lines (Sketch Safeguard) -->
       <path d="M142 160 L146 172 M178 160 L174 172" stroke="#A8A29E" stroke-width="0.8"/>`
    ),
    analysis: {
      garmentType: 'Haute Couture Strapless Ballgown',
      silhouette: 'Fitted Basque Bodice with Dramatic Grand Ballgown Skirt',
      imageTypeDetected: 'croquis_sketch',
      isSketch: true,
      sketchSafeguardNotes:
        'Identified as an illustrative fashion croquis sketch. The diagonal hatchings around the waist and skirt drape are artistic shadow rendering rather than physical stylelines. The deep sweetheart neckline and dropped basque point require internal boning channels, a waist stay, and an invisible center-back zipper.',
      closureRecommendations: {
        recommendedType: 'Center-Back Invisible Zipper with Hook & Eye + Internal Waist Stay Hook',
        placement: 'Center back extending 7 inches below the lowest basque waist point into skirt pleating',
        reasoning:
          'Due to the fitted strapless bodice and basque shape, the zipper must anchor securely while the internal waist stay bears 90% of the skirt weight.',
      },
      foundationRecommendations: [
        {
          id: 'found_1',
          title: 'Internal Waist Stay (Petersham Ribbon)',
          reason: 'Transfers the considerable weight of the heavy pleated duchess satin skirt directly to the wearer’s waist, preventing the strapless bodice from slipping down.',
          recommendedMaterials: '1-inch to 1.25-inch cotton Petersham grosgrain ribbon with heavy brass hook-and-eye closure.',
          urgency: 'essential',
          patternDraftingTip: 'Cut stay to exact snug waist measurement without ease; anchor securely to bodice side seams and princess seam allowances.',
        },
        {
          id: 'found_2',
          title: 'Bustier Corselette Foundation with Spiral Steel Bones',
          reason: 'Supports the sweetheart neckline and maintains vertical rigidity along the elongated basque bodice without buckling.',
          recommendedMaterials: 'Cotton coutil or heavy canvas interlining, 6mm spiral steel boning for curved princess seams, spring steel for center back.',
          urgency: 'essential',
          patternDraftingTip: 'Draft boning channels 1/2 inch away from seamlines; stop bones 3/4 inch above the lower basque seamline to prevent poking.',
        },
        {
          id: 'found_3',
          title: 'Horsehair Braid Hem Stiffening (3-inch)',
          reason: 'Gives the voluminous hemline its dramatic sculpted bell wave and prevents duchess satin from collapsing inwards.',
          recommendedMaterials: '3-inch crinoline horsehair braid with gathering thread along the upper edge.',
          urgency: 'recommended',
          patternDraftingTip: 'Ease upper edge along skirt hem curvature; blind stitch to underside facing with no exterior thread puncture.',
        },
      ],
      components: [
        {
          id: 'comp_1',
          name: 'Sweetheart Strapless Bodice with Basque Waist',
          category: 'bodice_neckline',
          description: 'Fitted strapless bodice featuring a deep sweetheart curve and dropped basque pointed waistline.',
          academicQuery: 'flat pattern drafting strapless sweetheart bodice basque waist',
          creatorQuery: 'how to draft and sew strapless corset basque waist dress tutorial',
          fabricBehaviorAdvice: 'Duchess satin requires heavy fusing and coutil underlayer to avoid rippling over bust contours.',
          skillLevel: 'Advanced',
          detectedSeamsOrDetails: ['Sweetheart neckline', 'Center-front dip', 'Princess stylelines', 'Basque point'],
        },
        {
          id: 'comp_2',
          name: 'Voluminous Box-Pleated Full Circle Ballgown Skirt',
          category: 'skirt_silhouette',
          description: 'Dramatic floor-length skirt engineered with deep knife or box pleats anchored into the basque seam.',
          academicQuery: 'pattern drafting full circle ballgown skirt box pleats',
          creatorQuery: 'how to sew ballgown skirt with pleats tutorial step by step',
          fabricBehaviorAdvice: 'Heavy satin holds crisp box pleat ridges; steam thoroughly on tailor’s ham.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['Waist pleating', 'Side seam pockets (optional)', 'Full sweep'],
        },
        {
          id: 'comp_3',
          name: 'Center-Back Invisible Zipper with Hook-and-Eye',
          category: 'closures',
          description: 'Concealed closure extending from upper back bodice down past the basque point into skirt seam.',
          academicQuery: 'installing invisible zipper across curved basque waist seam couture technique',
          creatorQuery: 'how to sew invisible zipper in heavy dress with waist seam',
          fabricBehaviorAdvice: 'Interface zipper seam allowances with 1-inch fusible stay tape to prevent rippling under tension.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['Center back seam', 'Waist seam crossing', 'Hook and eye closure'],
        },
        {
          id: 'comp_4',
          name: 'Sculpted Crinoline Horsehair Braid Hem',
          category: 'hem_finishes',
          description: 'Couture hemline finish utilizing 3-inch horsehair braid to maintain an architectural bell sweep.',
          academicQuery: 'horsehair braid hem attachment couture sewing tutorial',
          creatorQuery: 'how to sew horsehair braid into dress hem tutorial',
          fabricBehaviorAdvice: 'Gather the drawcord on horsehair braid to match the circular hem radius smoothly without puckers.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['3-inch horsehair braid', 'Facing stitch', 'Understitched edge'],
        },
      ],
      categoriesQueries: {
        assembly: {
          academic: 'complete assembly couture strapless ballgown with inner corselette',
          creator: 'making a couture ballgown dress from scratch full tutorial',
          summary: 'Full dress assembly sequencing: bodice construction, boning insertion, waist stay attachment, skirt pleating, and final waist joining.',
        },
        pattern: {
          academic: 'flat pattern drafting strapless bustier with basque waist and pleated ballgown skirt',
          creator: 'how to pattern draft strapless corset dress pattern making',
          summary: 'Drafting the 6-panel princess bodice with negative ease over bust and waist, followed by basque waist curve calculation.',
        },
        draping: {
          academic: 'draping strapless sweetheart bustier on dress form muslin manipulation',
          creator: 'draping a strapless dress on mannequin step by step',
          summary: 'Draping on standard dress form with marked style tape; pinching apex darts and establishing the dropped basque point.',
        },
        construction: {
          academic: 'couture sewing techniques boned bodice waist stay invisible zipper horsehair hem',
          creator: 'how to sew boning waist stay and horsehair hem in dress',
          summary: 'Step-by-step garment construction details: coutil interlining, bone tip capping, stay tape application, and edge finishes.',
        },
      },
      styleTags: ['Strapless', 'Basque Waist', 'Ballgown', 'Sweetheart Neck', 'Couture', 'Bridal', 'Box Pleats', 'Horsehair Hem'],
      recommendedFabrics: ['Silk Duchess Satin', 'Silk Mikado', 'Heavy Silk Taffeta', 'Silk Jacquard Brocade'],
      estimatedDifficulty: 'Couture',
      summaryObservations:
        'An opulent classical evening or bridal gown silhouette requiring mastery of internal foundations (waist stay + corselette) to support structural weight.',
    },
  },
  {
    id: 'sample_slip',
    name: '90s Bias-Cut Silk Slip Dress',
    subtitle: 'Minimalist cowl-neck silhouette cut on the true 45-degree grain',
    imageType: 'runway_shot',
    fabricNotes: '100% Silk Charmeuse (19 momme) cut on the true 45° bias grain, self-lined cowl neckline, spaghetti straps.',
    thumbnailSvg: createSketchSvg(
      '#0284C7',
      'RUNWAY PHOTO • 45° BIAS CUT',
      `<!-- Head & Hair -->
       <path d="M160 40 C154 40 149 48 149 58 C149 68 155 76 160 78 C165 76 171 68 171 58 C171 48 166 40 160 40 Z" fill="#F8FAFC" stroke="#0F172A"/>
       <!-- Delicate Spaghetti Straps -->
       <path d="M152 78 L146 112 M168 78 L174 112" stroke="#0284C7" stroke-width="1.2"/>
       <!-- Soft Cowl Drape -->
       <path d="M146 112 C154 126 166 126 174 112" stroke="#0284C7" stroke-width="1.6" fill="none"/>
       <path d="M148 118 C155 130 165 130 172 118" stroke="#38BDF8" stroke-width="1" fill="none"/>
       <!-- Fluid Bias Body -->
       <path d="M146 112 L144 170 C143 205 152 260 148 330 L136 415 C152 420 168 420 184 415 L172 330 C168 260 177 205 176 170 L174 112 Z" fill="#F0F9FF" stroke="#0284C7" stroke-width="1.8"/>
       <!-- 45-Degree Grain Indicators -->
       <g stroke="#BAE6FD" stroke-width="1" stroke-dasharray="3,3">
         <line x1="140" y1="180" x2="180" y2="220"/>
         <line x1="138" y1="230" x2="178" y2="270"/>
         <line x1="136" y1="280" x2="176" y2="320"/>
       </g>
       <!-- Rolled Baby Hem -->
       <path d="M136 415 C152 422 168 422 184 415" stroke="#0284C7" stroke-width="2"/>`
    ),
    analysis: {
      garmentType: 'Minimalist Bias-Cut Slip Dress',
      silhouette: 'Fluid Column / Sheath Draped on 45° Bias',
      imageTypeDetected: 'runway_shot',
      isSketch: false,
      sketchSafeguardNotes:
        'Confirmed finished garment / runway photo. True bias drape characteristics are prominent: soft natural elasticity contouring hips, fluid cowl neckline, and absence of rigid darts.',
      closureRecommendations: {
        recommendedType: 'No Zipper (Slip-on via Bias Give) OR Concealed Side Zipper with Stretch Stabilizer',
        placement: 'Left side seam below armhole if high-hip measurement is tight',
        reasoning:
          'True bias grain expands significantly over body curves. If the bust-to-hip ratio allows, no zipper is required, maintaining seamless fluid drape.',
      },
      foundationRecommendations: [
        {
          id: 'found_bias_1',
          title: 'Bias Stay Tape / Twill Tape along Neckline and Armscye',
          reason: 'Prevents bias edges from stretching out of shape permanently during wearing and pressing.',
          recommendedMaterials: '1/4-inch bias fusible stay tape or lightweight silk organza selvage strip.',
          urgency: 'essential',
          patternDraftingTip: 'Stay-stitch seamlines 1/16 inch inside the seam allowance immediately after cutting before handling fabric.',
        },
        {
          id: 'found_bias_2',
          title: 'Weight-Relaxation Hanging Period (24-48 Hours)',
          reason: 'Bias silk stretches under its own gravitational pull; hemming before relaxation causes unsightly wavy drooping.',
          recommendedMaterials: 'Padded dress hanger or dress form.',
          urgency: 'essential',
          patternDraftingTip: 'Hang garment for at least 24 hours before leveling and cutting the hemline with a skirt marker.',
        },
      ],
      components: [
        {
          id: 'comp_bias_1',
          name: 'Self-Faced Draped Cowl Neckline',
          category: 'bodice_neckline',
          description: 'Soft undulating draped front neckline folded on the true bias grain with an all-in-one facing.',
          academicQuery: 'flat pattern drafting bias cowl neck slip dress',
          creatorQuery: 'how to draft and sew a cowl neck slip dress tutorial',
          fabricBehaviorAdvice: 'Silk charmeuse must be cut on a strict 45-degree angle; even a 2-degree skew will cause twisting across the torso.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['Draped cowl fold', 'Spaghetti straps', 'Bias foldline'],
        },
        {
          id: 'comp_bias_2',
          name: 'True Bias Skirt Body with French Seams',
          category: 'skirt_silhouette',
          description: 'Diagonal grain skirt body contouring the lower back and hips with delicate French seams.',
          academicQuery: 'sewing bias cut french seams silk charmeuse tension adjustment',
          creatorQuery: 'how to sew bias cut slip dress french seams tutorial',
          fabricBehaviorAdvice: 'Use a size 65/9 microtex needle and stretch slightly while stitching with a subtle 0.5mm zigzag.',
          skillLevel: 'Advanced',
          detectedSeamsOrDetails: ['Side seams on bias', 'French seam finish'],
        },
        {
          id: 'comp_bias_3',
          name: 'Narrow Rouleau Spaghetti Straps',
          category: 'sleeves',
          description: 'Ultra-fine 1/8-inch fabric rouleau straps turned with loop turner.',
          academicQuery: 'making delicate silk rouleau spaghetti straps couture finish',
          creatorQuery: 'how to make thin spaghetti straps with loop turner easy',
          fabricBehaviorAdvice: 'Cut strap strips strictly on bias for smooth rounded curvature over shoulder bones.',
          skillLevel: 'Beginner',
          detectedSeamsOrDetails: ['Rouleau cord', 'Bartack anchor'],
        },
        {
          id: 'comp_bias_4',
          name: 'Baby Rolled Hem (Couture Hand or Foot)',
          category: 'hem_finishes',
          description: '1/16-inch baby rolled hem finished with ban-roll or hand-rolled edge.',
          academicQuery: 'couture baby rolled hem silk chiffon charmeuse tutorial',
          creatorQuery: 'how to sew tiny baby rolled hem on silk tutorial',
          fabricBehaviorAdvice: 'Stitch 1/8 inch from raw edge, trim to thread, roll and stitch again.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['Rolled edge', 'Micro-stitching'],
        },
      ],
      categoriesQueries: {
        assembly: {
          academic: 'complete assembly silk charmeuse bias cut slip dress couture techniques',
          creator: 'how to sew silk bias slip dress from start to finish tutorial',
          summary: 'Step-by-step order: strap construction, stay-stitching bias edges, cowl facing, French side seams, hanging 24hrs, baby hemming.',
        },
        pattern: {
          academic: 'pattern drafting bias cut slip dress slash and spread cowl neckline',
          creator: 'how to draft bias slip dress pattern with cowl neck',
          summary: 'Converting basic bodice sloper to bias alignment; slashing and spreading neckline by 4 to 6 inches for desired cowl depth.',
        },
        draping: {
          academic: 'draping cowl neckline on bias silk dress form grain alignment',
          creator: 'draping a cowl neck dress on mannequin tutorial',
          summary: 'Pinning fabric at 45 degrees, establishing center front drop, releasing side seam tension to achieve balanced soft cascading folds.',
        },
        construction: {
          academic: 'couture sewing silk charmeuse bias handling french seams baby hem',
          creator: 'sewing silk tips tricks french seams needle plate tissue paper',
          summary: 'Essential couture handling: tissue paper under feed dogs, microtex needles, fine silk pins, and gentle tension release.',
        },
      },
      styleTags: ['Bias Cut', 'Slip Dress', 'Silk Charmeuse', 'Cowl Neck', 'Spaghetti Straps', 'French Seams', '90s Minimalist'],
      recommendedFabrics: ['Silk Charmeuse (16-19mm)', 'Silk Crepe de Chine', 'Rayon Satin (Viscose)', 'Silk Georgette'],
      estimatedDifficulty: 'Advanced',
      summaryObservations:
        'A deceptive classic: visually minimal, but technically demanding due to bias grain stretch, grain-shift distortion, and unforgiving silk seams.',
    },
  },
  {
    id: 'sample_linen',
    name: 'Architectural Linen Lantern-Sleeve Dress',
    subtitle: 'Crisp structured day dress with curved lantern sleeves and button front',
    imageType: 'technical_flat',
    fabricNotes: 'Medium-weight washed European linen (210 GSM) with crisp hand, cotton batiste pocketing, coconut buttons.',
    thumbnailSvg: createSketchSvg(
      '#15803D',
      'TECHNICAL FLAT • LANTERN SLEEVE',
      `<!-- Mandarin Collar & V-Notch -->
       <path d="M148 108 L148 116 L172 116 L172 108" stroke="#15803D" stroke-width="1.6" fill="#F0FDF4"/>
       <!-- Front Button Placket -->
       <rect x="156" y="116" width="8" height="150" fill="#DCFCE7" stroke="#15803D" stroke-width="1.2"/>
       <circle cx="160" cy="130" r="1.5" fill="#15803D"/>
       <circle cx="160" cy="155" r="1.5" fill="#15803D"/>
       <circle cx="160" cy="180" r="1.5" fill="#15803D"/>
       <circle cx="160" cy="205" r="1.5" fill="#15803D"/>
       <circle cx="160" cy="230" r="1.5" fill="#15803D"/>
       <circle cx="160" cy="255" r="1.5" fill="#15803D"/>
       <!-- Bodice & A-Line Silhouette -->
       <path d="M148 116 L138 126 L134 185 L124 380 L196 380 L186 185 L182 126 L172 116 Z" fill="#F0FDF4" stroke="#15803D" stroke-width="1.8"/>
       <!-- Architectural Curved Lantern Sleeves -->
       <!-- Left Sleeve -->
       <path d="M138 126 C110 145 92 185 104 220 C116 250 134 260 136 265 L142 260 C136 250 126 230 124 200 C122 170 134 140 138 126 Z" fill="#DCFCE7" stroke="#15803D" stroke-width="1.6"/>
       <path d="M104 220 C120 225 130 225 142 218" stroke="#16A34A" stroke-width="1.2" stroke-dasharray="2,2"/>
       <!-- Right Sleeve -->
       <path d="M182 126 C210 145 228 185 216 220 C204 250 186 260 184 265 L178 260 C184 250 194 230 196 200 C198 170 186 140 182 126 Z" fill="#DCFCE7" stroke="#15803D" stroke-width="1.6"/>
       <path d="M216 220 C200 225 190 225 178 218" stroke="#16A34A" stroke-width="1.2" stroke-dasharray="2,2"/>
       <!-- In-Seam Pocket Stitch Details -->
       <path d="M132 230 C128 245 128 260 130 275" stroke="#15803D" stroke-width="1.4"/>
       <path d="M188 230 C192 245 192 260 190 275" stroke="#15803D" stroke-width="1.4"/>`
    ),
    analysis: {
      garmentType: 'Architectural Shift Dress',
      silhouette: 'Relaxed A-Line Shift with Dramatic Lantern Sleeves',
      imageTypeDetected: 'technical_flat',
      isSketch: false,
      sketchSafeguardNotes:
        'Recognized as an accurate 2D technical production flat. Seams, button spacing, cuff widths, and lantern sleeve horizontal seam joinery are explicitly defined with geometric precision.',
      closureRecommendations: {
        recommendedType: 'Center-Front Concealed or Exposed Button Placket',
        placement: 'Center front from mandarin neckline to mid-thigh',
        reasoning:
          'Functional front placket provides ease of dressing while complementing the crisp shirting aesthetic of medium-weight linen.',
      },
      foundationRecommendations: [
        {
          id: 'found_lin_1',
          title: 'Woven Fusible Interfacing for Collar, Placket & Sleeve Cuffs',
          reason: 'Medium-weight linen relaxes and creases with body heat; woven cotton interfacing prevents collar and placket collapse.',
          recommendedMaterials: 'Light-to-medium woven cotton fusible interfacing (Pellon SF101 or Vilene G700).',
          urgency: 'essential',
          patternDraftingTip: 'Cut interfacing without seam allowance or trim 1/8 inch inside seamlines to reduce bulk in turn-of-cloth.',
        },
        {
          id: 'found_lin_2',
          title: 'Organza or Horsehair Stay in Lantern Sleeve Elbow Seam',
          reason: 'Maintains the 3D parabolic bell expansion of the lantern sleeve silhouette without sagging at the elbow.',
          recommendedMaterials: '1-inch lightweight horsehair braid or crisp silk organza strip enclosed inside elbow seam.',
          urgency: 'recommended',
          patternDraftingTip: 'Press sleeve elbow seam open or towards the upper sleeve with stay strip caught in stitching.',
        },
      ],
      components: [
        {
          id: 'comp_lin_1',
          name: 'Two-Piece Sculpted Lantern Sleeve',
          category: 'sleeves',
          description: 'Two-piece volumetric sleeve with upper convex flare and lower concave cuff tapered join.',
          academicQuery: 'pattern drafting two piece lantern sleeve architectural volume',
          creatorQuery: 'how to pattern draft and sew lantern sleeves tutorial',
          fabricBehaviorAdvice: 'Crisp medium linen is ideal for this sleeve; press the joining seam open with wooden clapper for maximum volume.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['Horizontal elbow seam', 'Vertical underarm seam', 'Cuff band'],
        },
        {
          id: 'comp_lin_2',
          name: 'Mandarin Band Collar with V-Split',
          category: 'bodice_neckline',
          description: 'Stand collar contouring the neckline with a neat front split transition into the button placket.',
          academicQuery: 'mandarin stand collar pattern drafting clean finish facing',
          creatorQuery: 'how to sew mandarin collar on dress step by step tutorial',
          fabricBehaviorAdvice: 'Clip neck seam allowance precisely at 1/2-inch intervals so collar rolls smoothly without puckering.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['Stand collar band', 'Neckline notch'],
        },
        {
          id: 'comp_lin_3',
          name: 'Engineered Front Button Placket',
          category: 'closures',
          description: 'Continuous folded front placket with topstitched edges and horizontal buttonholes.',
          academicQuery: 'drafting sewing continuous front button placket dress shirtmaker method',
          creatorQuery: 'how to sew front button placket on dress tutorial',
          fabricBehaviorAdvice: 'Interface both top and under placket; use tear-away stabilizer beneath buttonholes to avoid linen distortion.',
          skillLevel: 'Intermediate',
          detectedSeamsOrDetails: ['Center front placket', 'Topstitching', 'Buttonholes'],
        },
        {
          id: 'comp_lin_4',
          name: 'Side In-Seam Pockets with Topstitch Anchor',
          category: 'skirt_silhouette',
          description: 'Deep teardrop pocket bags inserted into side seams and understitched to front pocket facing.',
          academicQuery: 'drafting sewing inseam pockets dress clean finish understitch',
          creatorQuery: 'how to sew inseam pockets into dress tutorial',
          fabricBehaviorAdvice: 'Use lightweight cotton batiste for pocket bag to eliminate bulky pocket show-through on hips.',
          skillLevel: 'Beginner',
          detectedSeamsOrDetails: ['Side seam', 'Pocket bag', 'Understitching'],
        },
      ],
      categoriesQueries: {
        assembly: {
          academic: 'complete construction order architectural linen dress lantern sleeves placket',
          creator: 'how to sew button down linen dress tutorial full guide',
          summary: 'Assembly order: interface placket & collar, construct lantern sleeves, assemble bodice, sew side seams with pockets, set sleeves, attach hem.',
        },
        pattern: {
          academic: 'flat pattern drafting two piece lantern sleeve and shift dress sloper modification',
          creator: 'pattern making tutorial lantern sleeve drafting',
          summary: 'Slashing sleeve block at elbow line, spreading upper section outward for flare, and drafting inverted lower sleeve section.',
        },
        draping: {
          academic: 'draping sculptural volume sleeves dress form paper prototype testing',
          creator: 'draping dramatic statement sleeves on mannequin tutorial',
          summary: 'Testing parabolic curves on muslin; pinning horizontal elbow circumference to determine optimal wearable fullness.',
        },
        construction: {
          academic: 'shirtmaking couture techniques edge topstitching linen flat felled seams',
          creator: 'sewing with linen tips clean seams pressing with clapper',
          summary: 'Mastering linen construction: pre-washing for shrinkage, pressing with wooden tailor clapper, and crisp 1/16-inch edge-stitching.',
        },
      },
      styleTags: ['Linen', 'Lantern Sleeves', 'Architectural', 'Shirt Dress', 'Mandarin Collar', 'In-Seam Pockets', 'Button Placket'],
      recommendedFabrics: ['European Washed Linen (200-240 GSM)', 'Crisp Cotton Poplin', 'Cotton Twill', 'Raw Silk Noil'],
      estimatedDifficulty: 'Intermediate',
      summaryObservations:
        'A striking contemporary design where sleeve geometry and crisp tailoring take center stage, requiring precise pressing and clean internal seam finishes.',
    },
  },
  {
    id: 'sample_plunge',
    name: 'Plunge Neckline Draped Chiffon Gown',
    subtitle: 'Editorial croquis with illusion plunge wire bridge & accordion sunray pleats',
    imageType: 'croquis_sketch',
    fabricNotes: 'Silk chiffon sunray accordion pleats over stretch silk crepe de chine slip, illusion nude micro-mesh plunge insert.',
    thumbnailSvg: createSketchSvg(
      '#7C3AED',
      'FASHION CROQUIS • PLUNGE DRAPE',
      `<!-- Head & Updo -->
       <path d="M160 36 C152 36 146 44 146 54 C146 66 153 74 160 76 C167 74 174 66 174 54 C174 44 168 36 160 36 Z" fill="#FAF5FF" stroke="#4C1D95"/>
       <!-- Deep Plunge V-Neckline -->
       <path d="M142 98 L160 180 L178 98" stroke="#7C3AED" stroke-width="2" fill="none"/>
       <!-- Illusion Mesh Bridge -->
       <path d="M152 140 L168 140 M155 160 L165 160" stroke="#C4B5FD" stroke-width="1" stroke-dasharray="2,2"/>
       <!-- Draped Bodice Folds -->
       <path d="M136 102 C146 130 156 165 160 180 C164 165 174 130 184 102" stroke="#7C3AED" stroke-width="1.4" fill="none"/>
       <path d="M134 115 C144 140 154 170 160 182" stroke="#A78BFA" stroke-width="1"/>
       <path d="M186 115 C176 140 166 170 160 182" stroke="#A78BFA" stroke-width="1"/>
       <!-- High Empire/Natural Waistband -->
       <rect x="144" y="180" width="32" height="16" rx="2" fill="#EDE9FE" stroke="#7C3AED" stroke-width="1.6"/>
       <!-- Cascading Pleated Chiffon Skirt -->
       <path d="M144 196 L108 410 C140 422 180 422 212 410 L176 196 Z" fill="#F5F3FF" stroke="#7C3AED" stroke-width="1.8"/>
       <!-- Sunray Pleat Rays -->
       <g stroke="#C4B5FD" stroke-width="1">
         <line x1="148" y1="196" x2="120" y2="412"/>
         <line x1="154" y1="196" x2="140" y2="416"/>
         <line x1="160" y1="196" x2="160" y2="418"/>
         <line x1="166" y1="196" x2="180" y2="416"/>
         <line x1="172" y1="196" x2="200" y2="412"/>
       </g>`
    ),
    analysis: {
      garmentType: 'Red Carpet Plunge Evening Gown',
      silhouette: 'Deep Plunge Fitted Waist with Sunray Pleated Chiffon Flare',
      imageTypeDetected: 'croquis_sketch',
      isSketch: true,
      sketchSafeguardNotes:
        'Fashion sketch with exaggerated neck-to-waist plunge. In physical construction, a plunge reaching the navel cannot hold tension without structural bridging: either an invisible nude illusion mesh inset, curved continuous plunge underwire, or silicone stay-tape grip along the edge.',
      closureRecommendations: {
        recommendedType: 'Concealed Center-Back Zipper with Nude Mesh Anchor',
        placement: 'Center back seam from upper neck/back band to hip line',
        reasoning:
          'Due to the open front plunge, all tension is held at the shoulders and back waist.',
      },
      foundationRecommendations: [
        {
          id: 'found_plunge_1',
          title: 'Plunge Wire Stabilizer & Nude Illusion Mesh Inset',
          reason: 'Prevents the deep V-neck from gaping open or splaying sideways during movement.',
          recommendedMaterials: 'Coated steel plunge wire or ultra-fine power mesh (skin tone match) with silicone stay-tape along edges.',
          urgency: 'essential',
          patternDraftingTip: 'Draft plunge wire channel onto the under-bust lining layer; do not stitch through the pleated exterior layer.',
        },
        {
          id: 'found_plunge_2',
          title: 'Inner Waist Stay Ribbon',
          reason: 'Locks the waistband firmly to the body so the heavy cascading pleated skirt does not drag the delicate plunge bodice down.',
          recommendedMaterials: '1-inch Petersham ribbon with waist hook-and-eye.',
          urgency: 'essential',
          patternDraftingTip: 'Anchor waist stay securely to side seam allowances of the lining.',
        },
      ],
      components: [
        {
          id: 'comp_plunge_1',
          name: 'Surplice / Deep Plunge Pleated Bodice',
          category: 'bodice_neckline',
          description: 'Dramatic V-neckline draped in micro-pleated chiffon over an engineered support foundation.',
          academicQuery: 'pattern drafting deep plunge neckline foundation wire illusion mesh',
          creatorQuery: 'how to sew deep plunge neckline dress with illusion mesh tutorial',
          fabricBehaviorAdvice: 'Chiffon requires French seams or organza-bound raw edges; use a fine rotary cutter for precision.',
          skillLevel: 'Couture Master',
          detectedSeamsOrDetails: ['Deep plunge edge', 'Draped gathers', 'Waistband join'],
        },
        {
          id: 'comp_plunge_2',
          name: 'Sunray Accordion Pleated Skirt',
          category: 'skirt_silhouette',
          description: 'Circular skirt with permanent heat-set sunray accordion pleats radiating from waistband to hem.',
          academicQuery: 'pattern drafting calculation sunray pleats accordion skirt sewing',
          creatorQuery: 'how to sew pleated chiffon skirt tutorial step by step',
          fabricBehaviorAdvice: 'Never press sunray pleats with an ordinary steam iron or you will flatten the mechanical heat-set memory.',
          skillLevel: 'Advanced',
          detectedSeamsOrDetails: ['Radiating pleat rays', 'Waist gather band'],
        },
        {
          id: 'comp_plunge_3',
          name: 'Micro Rolled Hem on Chiffon Pleats',
          category: 'hem_finishes',
          description: 'Whisper-light micro rolled hem or laser-cut sealed edge on pleated silk chiffon.',
          academicQuery: 'micro rolled hem on pleated chiffon couture technique',
          creatorQuery: 'how to hem pleated fabric dress clean finish tutorial',
          fabricBehaviorAdvice: 'Hemming pleated skirts must be done carefully pleat by pleat or using narrow rolled hem serger setting.',
          skillLevel: 'Advanced',
          detectedSeamsOrDetails: ['Pleated hem edge', 'Micro stitch'],
        },
      ],
      categoriesQueries: {
        assembly: {
          academic: 'complete assembly couture plunge evening gown pleated skirt illusion foundation',
          creator: 'how to make a red carpet evening gown sewing tutorial full',
          summary: 'Sequencing: inner corselette & plunge wire install, bodice draping, waistband assembly, skirt attachment, zipper installation.',
        },
        pattern: {
          academic: 'pattern drafting deep plunge neckline calculation bridge wire illusion mesh',
          creator: 'drafting deep v neckline pattern making tutorial',
          summary: 'Drafting negative ease across chest contour; creating plunge wire casing template.',
        },
        draping: {
          academic: 'draping sheer pleated chiffon on dress form bodice contouring',
          creator: 'draping chiffon dress on mannequin tutorial',
          summary: 'Manipulating pleated panels on bias, pinning with fine silk pins, shaping waist gathers without crushing pleat texture.',
        },
        construction: {
          academic: 'couture sewing silk chiffon sheer seams rolled hem plunge wire casing',
          creator: 'how to sew sheer fabrics and illusion mesh invisible seams',
          summary: 'Techniques for sewing with slippery sheer chiffon: tissue paper stabilizer, fine 60/8 needles, and transparent thread techniques.',
        },
      },
      styleTags: ['Plunge Neckline', 'Sunray Pleats', 'Chiffon', 'Evening Gown', 'Illusion Mesh', 'Red Carpet', 'Couture'],
      recommendedFabrics: ['Silk Chiffon', 'Silk Georgette', 'Poly Chiffon (Heat-Pleated)', 'Stretch Silk Crepe Lining'],
      estimatedDifficulty: 'Couture',
      summaryObservations:
        'A masterclass in sheer engineering: balancing transparent allure with invisible structural rigging (plunge wire + waist stay).',
    },
  },
];
