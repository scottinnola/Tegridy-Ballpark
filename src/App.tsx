import { useState } from 'react';
import { 
  Thermometer, 
  Home, 
  Zap, 
  DollarSign, 
  CheckCircle, 
  ArrowRight, 
  ArrowLeft, 
  Calculator,
  Wind,
  Building2,
  Phone,
  Mail,
  User,
  MapPin,
  Calendar,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import './App.css';

// Types
interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
  preferredDate: string;
}

interface SystemInfo {
  homeSize: string;
  stories: string;
  currentSystemAge: string;
  currentSystemType: string;
  ductworkCondition: string;
  problemAreas: string[];
}

interface Preferences {
  systemType: string;
  efficiency: string;
  brand: string;
  financing: string;
  urgency: string;
}

interface Estimate {
  equipmentCost: number;
  laborCost: number;
  materialsCost: number;
  permitCost: number;
  disposalCost: number;
  subtotal: number;
  profit: number;
  total: number;
  systemSize: string;
  recommendedUnit: string;
}

const STEPS = [
  { id: 1, title: 'Customer Info', icon: User },
  { id: 2, title: 'Home Details', icon: Home },
  { id: 3, title: 'Current System', icon: Thermometer },
  { id: 4, title: 'Preferences', icon: Zap },
  { id: 5, title: 'Your Estimate', icon: DollarSign },
];

// Equipment pricing database (wholesale costs - Tegridy Air internal)
const EQUIPMENT_COSTS: Record<string, Record<string, number>> = {
  'weather-king': {
    '1.5-ton-14seer': 1850,
    '2-ton-14seer': 2100,
    '2.5-ton-14seer': 2350,
    '3-ton-14seer': 2600,
    '3.5-ton-14seer': 2850,
    '4-ton-14seer': 3100,
    '5-ton-14seer': 3600,
    '2-ton-16seer': 2800,
    '3-ton-16seer': 3400,
    '4-ton-16seer': 4000,
    '5-ton-16seer': 4600,
  },
  'sure-comfort': {
    '1.5-ton-14seer': 1950,
    '2-ton-14seer': 2200,
    '2.5-ton-14seer': 2450,
    '3-ton-14seer': 2700,
    '3.5-ton-14seer': 2950,
    '4-ton-14seer': 3200,
    '5-ton-14seer': 3700,
    '2-ton-16seer': 2900,
    '3-ton-16seer': 3500,
    '4-ton-16seer': 4100,
    '5-ton-16seer': 4700,
  },
  'ruud': {
    '1.5-ton-14seer': 2400,
    '2-ton-14seer': 2800,
    '2.5-ton-14seer': 3100,
    '3-ton-14seer': 3400,
    '3.5-ton-14seer': 3700,
    '4-ton-14seer': 4000,
    '5-ton-14seer': 4600,
    '2-ton-16seer': 3500,
    '3-ton-16seer': 4200,
    '4-ton-16seer': 4900,
    '5-ton-16seer': 5600,
    '2-ton-17seer': 4200,
    '3-ton-17seer': 5000,
    '4-ton-17seer': 5800,
    '5-ton-17seer': 6600,
  },
};

// Labor hours by system size and complexity
const LABOR_HOURS: Record<string, number> = {
  'straight-replace': 6,
  'minor-duct': 8,
  'major-duct': 12,
  'new-location': 14,
};

const LABOR_RATE = 85; // per hour

function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    zipCode: '',
    preferredDate: '',
  });

  const [systemInfo, setSystemInfo] = useState<SystemInfo>({
    homeSize: '',
    stories: '',
    currentSystemAge: '',
    currentSystemType: '',
    ductworkCondition: '',
    problemAreas: [],
  });

  const [preferences, setPreferences] = useState<Preferences>({
    systemType: '',
    efficiency: '',
    brand: '',
    financing: '',
    urgency: '',
  });

  const [estimate, setEstimate] = useState<Estimate | null>(null);

  // Calculate system size based on home square footage
  const calculateSystemSize = (sqFt: string): string => {
    const size = parseInt(sqFt);
    if (size <= 900) return '1.5-ton';
    if (size <= 1200) return '2-ton';
    if (size <= 1500) return '2.5-ton';
    if (size <= 1800) return '3-ton';
    if (size <= 2200) return '3.5-ton';
    if (size <= 2600) return '4-ton';
    return '5-ton';
  };

  // Calculate estimate
  const calculateEstimate = (): Estimate => {
    const systemSize = calculateSystemSize(systemInfo.homeSize);
    const efficiency = preferences.efficiency || '14seer';
    const brand = preferences.brand || 'weather-king';
    
    const equipmentKey = `${systemSize}-${efficiency}`;
    const equipmentCost = EQUIPMENT_COSTS[brand][equipmentKey] || 3000;

    // Determine labor complexity
    let laborComplexity = 'straight-replace';
    if (systemInfo.ductworkCondition === 'needs-replacement') {
      laborComplexity = 'major-duct';
    } else if (systemInfo.ductworkCondition === 'needs-repairs') {
      laborComplexity = 'minor-duct';
    } else if (preferences.systemType === 'change-location') {
      laborComplexity = 'new-location';
    }

    const laborHours = LABOR_HOURS[laborComplexity];
    const laborCost = laborHours * LABOR_RATE;

    // Additional materials (refrigerant, line set, pad, etc.)
    const materialsCost = 350 + (systemInfo.problemAreas.length * 75);

    // Permits (New Orleans average)
    const permitCost = 250;

    // Disposal of old unit
    const disposalCost = 150;

    // Calculate subtotal
    const subtotal = equipmentCost + laborCost + materialsCost + permitCost + disposalCost;

    // Apply profit margin (50% gross margin = 100% markup on costs for net 33% profit)
    // Using 45% markup to achieve healthy profitability
    const profitMultiplier = 1.45;
    const total = Math.round(subtotal * profitMultiplier);
    const profit = total - subtotal;

    const brandNames: Record<string, string> = {
      'weather-king': 'Weather King',
      'sure-comfort': 'Sure Comfort',
      'ruud': 'RUUD',
    };

    const efficiencyLabels: Record<string, string> = {
      '14seer': '14 SEER',
      '16seer': '16 SEER',
      '17seer': '17 SEER',
    };

    return {
      equipmentCost,
      laborCost,
      materialsCost,
      permitCost,
      disposalCost,
      subtotal,
      profit,
      total,
      systemSize: systemSize.replace('-', ' '),
      recommendedUnit: `${brandNames[brand]} ${systemSize.replace('-', ' ')} ${efficiencyLabels[efficiency]}`,
    };
  };

  const handleNext = () => {
    if (currentStep === 4) {
      const newEstimate = calculateEstimate();
      setEstimate(newEstimate);
    }
    setCurrentStep((prev) => Math.min(prev + 1, 5));
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return customerInfo.name && customerInfo.phone && customerInfo.address && customerInfo.city;
      case 2:
        return systemInfo.homeSize && systemInfo.stories;
      case 3:
        return systemInfo.currentSystemAge && systemInfo.currentSystemType;
      case 4:
        return preferences.brand && preferences.efficiency;
      default:
        return true;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Disclaimer Dialog */}
      <Dialog open={showDisclaimer} onOpenChange={setShowDisclaimer}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Info className="w-5 h-5 text-blue-600" />
              Estimate Disclaimer
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-2">
              This tool provides a ballpark estimate based on the information you provide. 
              Actual costs may vary based on:
            </DialogDescription>
          </DialogHeader>
          <ul className="text-sm space-y-2 text-muted-foreground mt-2">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
              On-site inspection findings
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
              Electrical upgrades required
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
              Accessibility of installation area
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
              Current market pricing for equipment
            </li>
          </ul>
          <p className="text-sm font-medium text-center pt-4">
            A final quote will be provided after an in-home assessment.
          </p>
          <Button onClick={() => setShowDisclaimer(false)} className="w-full mt-4">
            I Understand
          </Button>
        </DialogContent>
      </Dialog>

      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Wind className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Tegridy Air</h1>
                <p className="text-xs text-slate-500">New Orleans HVAC Specialists</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1">
                <Phone className="w-4 h-4" />
                (504) 555-TEGRIDY
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = step.id === currentStep;
              const isCompleted = step.id < currentStep;
              
              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : isCompleted
                          ? 'bg-green-500 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs mt-1 font-medium hidden sm:block ${
                        isActive ? 'text-blue-600' : 'text-slate-500'
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div
                      className={`w-8 sm:w-16 h-1 mx-1 sm:mx-2 ${
                        isCompleted ? 'bg-green-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">
              {currentStep === 1 && 'Tell Us About Yourself'}
              {currentStep === 2 && 'Home Details'}
              {currentStep === 3 && 'Current System Information'}
              {currentStep === 4 && 'Your Preferences'}
              {currentStep === 5 && 'Your HVAC Estimate'}
            </CardTitle>
            <CardDescription>
              {currentStep === 1 && 'We need your contact information to send your estimate.'}
              {currentStep === 2 && 'Help us determine the right size system for your home.'}
              {currentStep === 3 && 'Tell us about your existing HVAC system.'}
              {currentStep === 4 && 'Choose your preferred options for the new system.'}
              {currentStep === 5 && 'Here is your detailed estimate breakdown.'}
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Step 1: Customer Info */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      placeholder="John Smith"
                      value={customerInfo.name}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      placeholder="(504) 555-1234"
                      value={customerInfo.phone}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    value={customerInfo.email}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Street Address *</Label>
                  <Input
                    id="address"
                    placeholder="123 Main Street"
                    value={customerInfo.address}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      placeholder="New Orleans"
                      value={customerInfo.city}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, city: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zipCode">ZIP Code</Label>
                    <Input
                      id="zipCode"
                      placeholder="70112"
                      value={customerInfo.zipCode}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, zipCode: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="preferredDate">Preferred Installation Date</Label>
                  <Input
                    id="preferredDate"
                    type="date"
                    value={customerInfo.preferredDate}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, preferredDate: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Step 2: Home Details */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label>Home Size (Square Feet) *</Label>
                  <RadioGroup
                    value={systemInfo.homeSize}
                    onValueChange={(value) => setSystemInfo({ ...systemInfo, homeSize: value })}
                    className="grid grid-cols-2 md:grid-cols-4 gap-3"
                  >
                    {['600-900', '901-1200', '1201-1500', '1501-1800', '1801-2200', '2201-2600', '2600+'].map((size) => (
                      <div key={size}>
                        <RadioGroupItem value={size} id={`size-${size}`} className="peer sr-only" />
                        <Label
                          htmlFor={`size-${size}`}
                          className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <Building2 className="mb-2 h-5 w-5" />
                          <span className="text-sm font-medium">{size} sq ft</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>Number of Stories *</Label>
                  <RadioGroup
                    value={systemInfo.stories}
                    onValueChange={(value) => setSystemInfo({ ...systemInfo, stories: value })}
                    className="grid grid-cols-3 gap-3"
                  >
                    {['1', '2', '3+'].map((story) => (
                      <div key={story}>
                        <RadioGroupItem value={story} id={`story-${story}`} className="peer sr-only" />
                        <Label
                          htmlFor={`story-${story}`}
                          className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <span className="text-lg font-bold">{story}</span>
                          <span className="text-xs text-muted-foreground">{story === '1' ? 'Story' : 'Stories'}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-800 flex items-start gap-2">
                    <Info className="w-4 h-4 mt-0.5 shrink-0" />
                    Based on your home size, we'll recommend the appropriate tonnage for optimal cooling efficiency in New Orleans' climate.
                  </p>
                </div>
              </div>
            )}

            {/* Step 3: Current System */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label>Current System Age</Label>
                  <RadioGroup
                    value={systemInfo.currentSystemAge}
                    onValueChange={(value) => setSystemInfo({ ...systemInfo, currentSystemAge: value })}
                    className="grid grid-cols-2 md:grid-cols-4 gap-3"
                  >
                    {['0-5 years', '6-10 years', '11-15 years', '16+ years', 'Unknown'].map((age) => (
                      <div key={age}>
                        <RadioGroupItem value={age} id={`age-${age}`} className="peer sr-only" />
                        <Label
                          htmlFor={`age-${age}`}
                          className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <Calendar className="mb-2 h-5 w-5" />
                          <span className="text-sm font-medium">{age}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>Current System Type</Label>
                  <RadioGroup
                    value={systemInfo.currentSystemType}
                    onValueChange={(value) => setSystemInfo({ ...systemInfo, currentSystemType: value })}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    {[
                      { value: 'central-ac', label: 'Central AC', desc: 'Traditional split system' },
                      { value: 'heat-pump', label: 'Heat Pump', desc: 'Heating and cooling' },
                      { value: 'package-unit', label: 'Package Unit', desc: 'All-in-one rooftop/ground' },
                      { value: 'ductless', label: 'Ductless Mini-Split', desc: 'No ductwork' },
                      { value: 'window-units', label: 'Window Units', desc: 'No central system' },
                      { value: 'none', label: 'No Current System', desc: 'New construction' },
                    ].map((type) => (
                      <div key={type.value}>
                        <RadioGroupItem value={type.value} id={`type-${type.value}`} className="peer sr-only" />
                        <Label
                          htmlFor={`type-${type.value}`}
                          className="flex flex-col rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <span className="font-medium">{type.label}</span>
                          <span className="text-xs text-muted-foreground">{type.desc}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>Ductwork Condition</Label>
                  <RadioGroup
                    value={systemInfo.ductworkCondition}
                    onValueChange={(value) => setSystemInfo({ ...systemInfo, ductworkCondition: value })}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    {[
                      { value: 'good', label: 'Good Condition', desc: 'No repairs needed' },
                      { value: 'needs-repairs', label: 'Needs Minor Repairs', desc: 'Some leaks/sealing needed' },
                      { value: 'needs-replacement', label: 'Needs Replacement', desc: 'Old or damaged ducts' },
                      { value: 'no-ductwork', label: 'No Existing Ductwork', desc: 'New installation required' },
                      { value: 'unknown', label: 'Not Sure', desc: 'Need professional assessment' },
                    ].map((duct) => (
                      <div key={duct.value}>
                        <RadioGroupItem value={duct.value} id={`duct-${duct.value}`} className="peer sr-only" />
                        <Label
                          htmlFor={`duct-${duct.value}`}
                          className="flex flex-col rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <span className="font-medium">{duct.label}</span>
                          <span className="text-xs text-muted-foreground">{duct.desc}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>Problem Areas (Select all that apply)</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { id: 'hot-spots', label: 'Hot spots in certain rooms' },
                      { id: 'high-bills', label: 'Unusually high energy bills' },
                      { id: 'poor-airflow', label: 'Poor airflow from vents' },
                      { id: 'frequent-repairs', label: 'Frequent breakdowns' },
                      { id: 'loud-noise', label: 'Loud operation noise' },
                      { id: 'humidity', label: 'High indoor humidity' },
                    ].map((problem) => (
                      <div key={problem.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={problem.id}
                          checked={systemInfo.problemAreas.includes(problem.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSystemInfo({
                                ...systemInfo,
                                problemAreas: [...systemInfo.problemAreas, problem.id],
                              });
                            } else {
                              setSystemInfo({
                                ...systemInfo,
                                problemAreas: systemInfo.problemAreas.filter((p) => p !== problem.id),
                              });
                            }
                          }}
                        />
                        <Label htmlFor={problem.id} className="text-sm cursor-pointer">
                          {problem.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Preferences */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label>Preferred Brand *</Label>
                  <RadioGroup
                    value={preferences.brand}
                    onValueChange={(value) => setPreferences({ ...preferences, brand: value })}
                    className="grid grid-cols-1 md:grid-cols-3 gap-3"
                  >
                    {[
                      { value: 'weather-king', label: 'Weather King', desc: 'Budget-friendly, reliable', badge: 'Value' },
                      { value: 'sure-comfort', label: 'Sure Comfort', desc: 'Mid-range quality', badge: 'Popular' },
                      { value: 'ruud', label: 'RUUD', desc: 'Premium efficiency', badge: 'Best' },
                    ].map((brand) => (
                      <div key={brand.value}>
                        <RadioGroupItem value={brand.value} id={`brand-${brand.value}`} className="peer sr-only" />
                        <Label
                          htmlFor={`brand-${brand.value}`}
                          className="flex flex-col rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer h-full"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">{brand.label}</span>
                            <Badge variant="secondary" className="text-xs">{brand.badge}</Badge>
                          </div>
                          <span className="text-xs text-muted-foreground">{brand.desc}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>Efficiency Rating (SEER) *</Label>
                  <RadioGroup
                    value={preferences.efficiency}
                    onValueChange={(value) => setPreferences({ ...preferences, efficiency: value })}
                    className="grid grid-cols-1 md:grid-cols-3 gap-3"
                  >
                    {[
                      { value: '14seer', label: '14 SEER', desc: 'Standard efficiency', savings: 'Meets minimum' },
                      { value: '16seer', label: '16 SEER', desc: 'High efficiency', savings: '~15% savings' },
                      { value: '17seer', label: '17 SEER', desc: 'Ultra efficiency', savings: '~25% savings' },
                    ].map((seer) => (
                      <div key={seer.value}>
                        <RadioGroupItem value={seer.value} id={`seer-${seer.value}`} className="peer sr-only" />
                        <Label
                          htmlFor={`seer-${seer.value}`}
                          className="flex flex-col rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer h-full"
                        >
                          <span className="font-medium">{seer.label}</span>
                          <span className="text-xs text-muted-foreground">{seer.desc}</span>
                          <Badge className="mt-2 w-fit text-xs bg-green-100 text-green-700 hover:bg-green-100">{seer.savings}</Badge>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>Installation Type</Label>
                  <RadioGroup
                    value={preferences.systemType}
                    onValueChange={(value) => setPreferences({ ...preferences, systemType: value })}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    {[
                      { value: 'standard-replace', label: 'Standard Replacement', desc: 'Same location, existing ductwork' },
                      { value: 'change-location', label: 'Change Location', desc: 'Move unit to different area' },
                      { value: 'upgrade-system', label: 'System Upgrade', desc: 'Add zones or features' },
                    ].map((type) => (
                      <div key={type.value}>
                        <RadioGroupItem value={type.value} id={`install-${type.value}`} className="peer sr-only" />
                        <Label
                          htmlFor={`install-${type.value}`}
                          className="flex flex-col rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <span className="font-medium">{type.label}</span>
                          <span className="text-xs text-muted-foreground">{type.desc}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>Financing Preference</Label>
                  <RadioGroup
                    value={preferences.financing}
                    onValueChange={(value) => setPreferences({ ...preferences, financing: value })}
                    className="grid grid-cols-1 md:grid-cols-3 gap-3"
                  >
                    {[
                      { value: 'cash', label: 'Cash/Check', desc: 'Full payment' },
                      { value: 'finance', label: 'Financing', desc: 'Monthly payments' },
                      { value: 'undecided', label: 'Undecided', desc: 'Discuss options' },
                    ].map((fin) => (
                      <div key={fin.value}>
                        <RadioGroupItem value={fin.value} id={`fin-${fin.value}`} className="peer sr-only" />
                        <Label
                          htmlFor={`fin-${fin.value}`}
                          className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <span className="font-medium">{fin.label}</span>
                          <span className="text-xs text-muted-foreground">{fin.desc}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label>How urgent is your need?</Label>
                  <RadioGroup
                    value={preferences.urgency}
                    onValueChange={(value) => setPreferences({ ...preferences, urgency: value })}
                    className="grid grid-cols-2 md:grid-cols-4 gap-3"
                  >
                    {[
                      { value: 'emergency', label: 'Emergency', desc: 'No AC now' },
                      { value: 'soon', label: 'This Week', desc: 'Within 7 days' },
                      { value: 'month', label: 'This Month', desc: 'Flexible' },
                      { value: 'planning', label: 'Planning', desc: 'Future project' },
                    ].map((urg) => (
                      <div key={urg.value}>
                        <RadioGroupItem value={urg.value} id={`urg-${urg.value}`} className="peer sr-only" />
                        <Label
                          htmlFor={`urg-${urg.value}`}
                          className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-600 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                        >
                          <span className="font-medium text-sm">{urg.label}</span>
                          <span className="text-xs text-muted-foreground">{urg.desc}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              </div>
            )}

            {/* Step 5: Estimate Results */}
            {currentStep === 5 && estimate && (
              <div className="space-y-6">
                {/* Recommended System */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-blue-900 mb-2 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    Recommended System
                  </h3>
                  <p className="text-2xl font-bold text-blue-800">{estimate.recommendedUnit}</p>
                  <p className="text-sm text-blue-600 mt-1">
                    Based on your {systemInfo.homeSize} sq ft home in New Orleans
                  </p>
                </div>

                {/* Cost Breakdown */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Cost Breakdown</h3>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center py-2">
                      <span className="text-slate-600">Equipment (Unit Only)</span>
                      <span className="font-medium">{formatCurrency(estimate.equipmentCost)}</span>
                    </div>
                    <Separator />
                    
                    <div className="flex justify-between items-center py-2">
                      <span className="text-slate-600">Labor & Installation</span>
                      <span className="font-medium">{formatCurrency(estimate.laborCost)}</span>
                    </div>
                    <Separator />
                    
                    <div className="flex justify-between items-center py-2">
                      <span className="text-slate-600">Materials & Supplies</span>
                      <span className="font-medium">{formatCurrency(estimate.materialsCost)}</span>
                    </div>
                    <Separator />
                    
                    <div className="flex justify-between items-center py-2">
                      <span className="text-slate-600">Permits & Inspections</span>
                      <span className="font-medium">{formatCurrency(estimate.permitCost)}</span>
                    </div>
                    <Separator />
                    
                    <div className="flex justify-between items-center py-2">
                      <span className="text-slate-600">Disposal of Old Unit</span>
                      <span className="font-medium">{formatCurrency(estimate.disposalCost)}</span>
                    </div>
                    <Separator />
                    
                    <div className="flex justify-between items-center py-2 bg-slate-50 px-3 rounded">
                      <span className="font-medium text-slate-700">Subtotal</span>
                      <span className="font-medium">{formatCurrency(estimate.subtotal)}</span>
                    </div>
                    <Separator />
                    
                    <div className="flex justify-between items-center py-3 bg-green-50 px-3 rounded-lg border border-green-200">
                      <div>
                        <span className="font-bold text-green-900 text-xl">Total Investment</span>
                        <p className="text-xs text-green-700">Includes warranty & 1-year maintenance</p>
                      </div>
                      <span className="font-bold text-green-900 text-3xl">{formatCurrency(estimate.total)}</span>
                    </div>
                  </div>
                </div>

                {/* What's Included */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">What's Included</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      'Complete system removal & disposal',
                      'New condenser unit installation',
                      'Evaporator coil replacement',
                      'Refrigerant line set',
                      'Electrical connections',
                      'Concrete pad (if needed)',
                      '10-year parts warranty',
                      '1-year labor warranty',
                      '1-year maintenance plan',
                      'City permits & inspections',
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                        <span className="text-sm text-slate-700">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financing Options */}
                <div className="bg-slate-50 p-4 rounded-lg">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    Financing Available
                  </h3>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{formatCurrency(estimate.total / 60)}</p>
                      <p className="text-xs text-slate-500">per month (60 mo)</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{formatCurrency(estimate.total / 120)}</p>
                      <p className="text-xs text-slate-500">per month (120 mo)</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-600">0%</p>
                      <p className="text-xs text-slate-500">promotional APR*</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">*Subject to credit approval. Terms and conditions apply.</p>
                </div>

                {/* Next Steps */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Ready to Move Forward?</h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-700" size="lg">
                      <Phone className="w-4 h-4 mr-2" />
                      Call to Schedule
                    </Button>
                    <Button className="flex-1" variant="outline" size="lg">
                      <Mail className="w-4 h-4 mr-2" />
                      Email Estimate
                    </Button>
                  </div>
                  <p className="text-sm text-slate-500 text-center">
                    A Tegridy Air technician will perform a free in-home assessment to confirm this estimate.
                  </p>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            {currentStep < 5 && (
              <div className="flex justify-between pt-4">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  disabled={currentStep === 1}
                  className={currentStep === 1 ? 'invisible' : ''}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  disabled={!isStepValid()}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {currentStep === 4 ? (
                    <>
                      <Calculator className="w-4 h-4 mr-2" />
                      Get My Estimate
                    </>
                  ) : (
                    <>
                      Next
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            )}

            {currentStep === 5 && (
              <div className="flex justify-center pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentStep(1);
                    setCustomerInfo({
                      name: '',
                      email: '',
                      phone: '',
                      address: '',
                      city: '',
                      zipCode: '',
                      preferredDate: '',
                    });
                    setSystemInfo({
                      homeSize: '',
                      stories: '',
                      currentSystemAge: '',
                      currentSystemType: '',
                      ductworkCondition: '',
                      problemAreas: [],
                    });
                    setPreferences({
                      systemType: '',
                      efficiency: '',
                      brand: '',
                      financing: '',
                      urgency: '',
                    });
                    setEstimate(null);
                  }}
                >
                  Start New Estimate
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <footer className="mt-8 text-center text-sm text-slate-500">
          <div className="flex items-center justify-center gap-2 mb-2">
            <MapPin className="w-4 h-4" />
            <span>Serving New Orleans, Metairie, Kenner, and surrounding areas</span>
          </div>
          <p>Licensed & Insured Louisiana HVAC Contractor</p>
          <p className="mt-2">© 2025 Tegridy Air. All rights reserved.</p>
        </footer>
      </main>
    </div>
  );
}

export default App;
