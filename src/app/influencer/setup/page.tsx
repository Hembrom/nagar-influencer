"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { saveInfluencerProfile } from "@/lib/profile";

const CONTENT_CATEGORIES = [
  "Fashion",
  "Beauty",
  "Lifestyle",
  "Fitness",
  "Travel",
  "Entertainment",
  "Technology",
  "Food",
  "Other",
];

const SOCIAL_PLATFORMS = [
  { name: "Instagram", icon: "📷", key: "instagram" },
  { name: "YouTube", icon: "▶️", key: "youtube" },
  { name: "TikTok", icon: "♪", key: "tiktok" },
];

const MAHARASHTRA_CITIES = [
  "Mumbai, Maharashtra",
  "Pune, Maharashtra",
  "Nagpur, Maharashtra",
  "Amravati, Maharashtra",
  "Nasik, Maharashtra",
  "Aurangabad, Maharashtra",
  "Solapur, Maharashtra",
  "Jalgaon, Maharashtra",
  "Kolhapur, Maharashtra",
  "Thane, Maharashtra",
  "Navi Mumbai, Maharashtra",
  "Akola, Maharashtra",
  "Wardha, Maharashtra",
  "Yavatmal, Maharashtra",
  "Latur, Maharashtra",
  "Parbhani, Maharashtra",
  "Hingoli, Maharashtra",
  "Beed, Maharashtra",
];

export default function InfluencerSetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [socialLinks, setSocialLinks] = useState({ instagram: "", youtube: "", tiktok: "" });
  const [audienceSize, setAudienceSize] = useState("");
  const [collaborationInterests, setCollaborationInterests] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState<string[]>(["", "", "", "", ""]);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);

  // Load existing profile on mount
  useEffect(() => {
    const savedProfile = localStorage.getItem("influencer_profile");
    if (savedProfile) {
      try {
        const profile = JSON.parse(savedProfile);
        setProfilePhoto(profile.profilePhoto || null);
        setDisplayName(profile.displayName || "");
        setBio(profile.bio || "");
        setLocation(profile.location || "");
        setSelectedCategories(new Set(profile.categories || []));
        setSocialLinks(profile.socialLinks || { instagram: "", youtube: "", tiktok: "" });
        setAudienceSize(profile.audienceSize || "");
        setCollaborationInterests(profile.collaborationInterests?.join?.(", ") || "");
        
        // Ensure portfolioLinks always has 5 fields
        const savedLinks = profile.portfolioLinks || [];
        const portfolioArray = [...savedLinks];
        while (portfolioArray.length < 5) {
          portfolioArray.push("");
        }
        setPortfolioLinks(portfolioArray.slice(0, 5));
        
        console.log("Profile loaded from localStorage:", profile);
      } catch (e) {
        console.error("Error loading profile:", e);
      }
    }
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setProfilePhoto(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleCategory = (category: string) => {
    const next = new Set(selectedCategories);
    if (next.has(category)) {
      next.delete(category);
    } else {
      next.add(category);
    }
    setSelectedCategories(next);
  };

  const updateSocialLink = (platform: string, value: string) => {
    setSocialLinks({ ...socialLinks, [platform]: value });
  };

  const handlePortfolioLinkChange = (index: number, value: string) => {
    const next = [...portfolioLinks];
    next[index] = value;
    setPortfolioLinks(next);
  };

  const handleLocationChange = (value: string) => {
    setLocation(value);
    // Filter cities based on input
    if (value.trim().length > 0) {
      const filtered = MAHARASHTRA_CITIES.filter(city =>
        city.toLowerCase().includes(value.toLowerCase())
      );
      setLocationSuggestions(filtered);
    } else {
      setLocationSuggestions([]);
    }
  };

  const handleSaveProfile = async () => {
    const newErrors: { [key: string]: string } = {};

    // Validate required fields
    if (!displayName.trim()) {
      newErrors.displayName = "Display name is required";
    }
    if (!bio.trim()) {
      newErrors.bio = "Bio is required";
    }
    if (selectedCategories.size === 0) {
      newErrors.categories = "Select at least one content category";
    }

    setErrors(newErrors);

    // If there are errors, scroll to top and don't proceed
    if (Object.keys(newErrors).length > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const profile = {
      displayName,
      bio,
      location,
      profilePhoto,
      categories: Array.from(selectedCategories),
      socialLinks,
      audienceSize,
      collaborationInterests: collaborationInterests.split(",").map(c => c.trim()).filter(c => c),
      portfolioLinks: portfolioLinks.filter(link => link.trim()),
      createdAt: new Date().toISOString(),
    };

    // Get user ID and save profile
    try {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user?.id) {
        console.error("❌ Error getting user:", userError);
        setErrors({ save: "Error saving profile. Please sign in again." });
        return;
      }

      // Save to localStorage and Supabase
      await saveInfluencerProfile(user.id, profile);
      console.log("✓ Profile saved successfully (check browser console for Supabase save status)", profile);
      setErrors({}); // Clear errors on success
    } catch (e) {
      console.error("❌ Error saving profile:", e);
      const errorMsg = e instanceof Error ? e.message : String(e);
      setErrors({ save: `Error saving profile: ${errorMsg}` });
      return;
    }

    router.push("/influencer/dashboard");
  };

  return (
    <div className="influencer-setup-page" style={{ background: "#f5f3ff", minHeight: "100vh", padding: "32px 24px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto", width: "100%" }}>
        {/* HEADER */}
        <div className="influencer-setup-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "40px", gap: "16px" }}>
          <div>
            <button
              onClick={() => router.back()}
              style={{
                background: "none",
                border: "none",
                fontSize: "14px",
                fontWeight: "600",
                color: "#6366f1",
                cursor: "pointer",
                marginBottom: "16px",
              }}
            >
              ← Back
            </button>
            <h1 style={{ fontSize: "32px", fontWeight: "700", margin: "0", color: "#1a1a1a" }}>
              Tell Us About Yourself
            </h1>
            <p style={{ fontSize: "14px", color: "#666", margin: "8px 0 0 0" }}>
              This information helps brands understand you better.
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <button
              onClick={() => router.push("/influencer/dashboard")}
              style={{
                background: "none",
                border: "none",
                fontSize: "14px",
                fontWeight: "600",
                color: "#6366f1",
                cursor: "pointer",
              }}
            >
              Skip for now
            </button>
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="influencer-setup-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "48px" }}>
          {/* LEFT COLUMN */}
          <div className="influencer-setup-column" style={{ maxWidth: "500px", width: "100%" }}>
            {/* Profile Photo */}
            <div style={{ marginBottom: "32px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "16px", color: "#1a1a1a" }}>
                Profile Photo
              </label>
              <div style={{ position: "relative", display: "inline-block", width: "150px" }}>
                <div
                  style={{
                    width: "150px",
                    height: "150px",
                    borderRadius: "50%",
                    background: "#e9e5ff",
                    border: "3px solid #6366f1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    cursor: "pointer",
                    overflow: "hidden",
                  }}
                >
                  {profilePhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profilePhoto}
                      alt="Profile"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: "48px" }}>📷</span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                      opacity: 0,
                      cursor: "pointer",
                    }}
                  />
                </div>
                <button
                  onClick={() => {
                    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
                    fileInput?.click();
                  }}
                  style={{
                    position: "absolute",
                    bottom: 0,
                    right: 0,
                    width: "48px",
                    height: "48px",
                    borderRadius: "50%",
                    background: "#6366f1",
                    color: "white",
                    border: "3px solid white",
                    fontSize: "20px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#4f46e5";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#6366f1";
                  }}
                >
                  📷
                </button>
              </div>
              <div style={{ marginTop: "16px" }}>
                <p style={{ fontSize: "12px", color: "#666", margin: "0 0 8px 0" }}>
                  {profilePhoto ? "✓ Photo uploaded" : "No photo selected"}
                </p>
                <button
                  onClick={() => {
                    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
                    fileInput?.click();
                  }}
                  style={{
                    padding: "8px 14px",
                    background: profilePhoto ? "#f0f9ff" : "#6366f1",
                    color: profilePhoto ? "#1e40af" : "white",
                    border: profilePhoto ? "1px solid #bfdbfe" : "none",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    if (profilePhoto) {
                      e.currentTarget.style.background = "#e0f2fe";
                    } else {
                      e.currentTarget.style.background = "#4f46e5";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (profilePhoto) {
                      e.currentTarget.style.background = "#f0f9ff";
                    } else {
                      e.currentTarget.style.background = "#6366f1";
                    }
                  }}
                >
                  {profilePhoto ? "📷 Change Photo" : "📷 Upload Photo"}
                </button>
                {profilePhoto && (
                  <button
                    onClick={() => setProfilePhoto(null)}
                    style={{
                      marginLeft: "8px",
                      padding: "8px 14px",
                      background: "#fee2e2",
                      color: "#991b1b",
                      border: "1px solid #fecaca",
                      borderRadius: "6px",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "#fecaca";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "#fee2e2";
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {/* Display Name */}
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "8px", color: "#1a1a1a" }}>
                Display Name <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (errors.displayName) {
                    setErrors({ ...errors, displayName: "" });
                  }
                }}
                placeholder="Alex Creator"
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  border: errors.displayName ? "1px solid #ff6b6b" : "1px solid #e9e5ff",
                  borderRadius: "8px",
                  fontSize: "14px",
                  background: "white",
                  boxSizing: "border-box",
                }}
              />
              {errors.displayName && (
                <p style={{ fontSize: "12px", color: "#ff6b6b", margin: "6px 0 0 0" }}>
                  ⚠️ {errors.displayName}
                </p>
              )}
            </div>

            {/* Bio */}
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "8px", color: "#1a1a1a" }}>
                Bio / About Me <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <textarea
                value={bio}
                onChange={(e) => {
                  setBio(e.target.value.slice(0, 300));
                  if (errors.bio) {
                    setErrors({ ...errors, bio: "" });
                  }
                }}
                placeholder="Tell us what you create, your niche, and what makes you unique..."
                style={{
                  width: "100%",
                  minHeight: "120px",
                  padding: "12px 14px",
                  border: errors.bio ? "1px solid #ff6b6b" : "1px solid #e9e5ff",
                  borderRadius: "8px",
                  fontSize: "14px",
                  background: "white",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                  resize: "vertical",
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "6px" }}>
                <p style={{ fontSize: "12px", color: errors.bio ? "#ff6b6b" : "#999", margin: "0" }}>
                  {errors.bio ? `⚠️ ${errors.bio}` : ""}
                </p>
                <p style={{ fontSize: "12px", color: "#999", margin: "0", textAlign: "right" }}>
                  {bio.length}/300
                </p>
              </div>
            </div>

            {/* Location */}
            <div style={{ marginBottom: "24px", position: "relative" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "8px", color: "#1a1a1a" }}>
                Location <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => handleLocationChange(e.target.value)}
                placeholder="Type city name (e.g., Mumbai, Pune, Nasik...)"
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  border: "1px solid #e9e5ff",
                  borderRadius: "8px",
                  fontSize: "14px",
                  background: "white",
                  boxSizing: "border-box",
                }}
              />
              {locationSuggestions.length > 0 && (
                <div style={{
                  position: "absolute",
                  top: "100%",
                  left: "0",
                  right: "0",
                  background: "white",
                  border: "1px solid #e9e5ff",
                  borderTop: "none",
                  borderRadius: "0 0 8px 8px",
                  zIndex: 10,
                  maxHeight: "200px",
                  overflowY: "auto",
                }}>
                  {locationSuggestions.map((city, i) => (
                    <div
                      key={i}
                      onClick={() => {
                        setLocation(city);
                        setLocationSuggestions([]);
                      }}
                      style={{
                        padding: "10px 14px",
                        cursor: "pointer",
                        borderBottom: i < locationSuggestions.length - 1 ? "1px solid #f0f0f0" : "none",
                        fontSize: "14px",
                        color: "#1a1a1a",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "#f5f3ff";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "white";
                      }}
                    >
                      📍 {city}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="influencer-setup-column" style={{ width: "100%" }}>
            {/* Content Categories */}
            <div style={{ marginBottom: "32px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "12px", color: "#1a1a1a" }}>
                Content Categories <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <div className="influencer-category-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", marginBottom: "8px" }}>
                {CONTENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      toggleCategory(cat);
                      if (errors.categories) {
                        setErrors({ ...errors, categories: "" });
                      }
                    }}
                    style={{
                      padding: "10px 12px",
                      border: selectedCategories.has(cat) ? "2px solid #6366f1" : "1px solid #e9e5ff",
                      borderRadius: "8px",
                      background: selectedCategories.has(cat) ? "#e9e5ff" : "white",
                      fontSize: "13px",
                      fontWeight: "600",
                      color: selectedCategories.has(cat) ? "#6366f1" : "#666",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    {selectedCategories.has(cat) ? "✓" : "○"} {cat}
                  </button>
                ))}
              </div>
              {errors.categories && (
                <p style={{ fontSize: "12px", color: "#ff6b6b", margin: "0" }}>
                  ⚠️ {errors.categories}
                </p>
              )}
            </div>

            {/* Social Media Links */}
            <div style={{ marginBottom: "32px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "12px", color: "#1a1a1a" }}>
                Social Media Links
              </label>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {SOCIAL_PLATFORMS.map((platform) => (
                  <div key={platform.key} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span style={{ fontSize: "20px", width: "24px", textAlign: "center" }}>{platform.icon}</span>
                    <input
                      type="text"
                      value={socialLinks[platform.key as keyof typeof socialLinks]}
                      onChange={(e) => updateSocialLink(platform.key, e.target.value)}
                      placeholder={`@${platform.key}handle`}
                      style={{
                        flex: 1,
                        padding: "10px 12px",
                        border: "1px solid #e9e5ff",
                        borderRadius: "8px",
                        fontSize: "13px",
                        background: "white",
                      }}
                    />
                    <button
                      onClick={() => updateSocialLink(platform.key, "")}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#999",
                        cursor: "pointer",
                        fontSize: "16px",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Audience Size */}
            <div style={{ marginBottom: "32px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "8px", color: "#1a1a1a" }}>
                Audience Size (Total Followers) <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <select
                value={audienceSize}
                onChange={(e) => setAudienceSize(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  border: "1px solid #e9e5ff",
                  borderRadius: "8px",
                  fontSize: "14px",
                  background: "white",
                  cursor: "pointer",
                }}
              >
                <option value="">Select range</option>
                <option value="1K - 10K">1K - 10K</option>
                <option value="10K - 50K">10K - 50K</option>
                <option value="50K - 100K">50K - 100K</option>
                <option value="100K - 500K">100K - 500K</option>
                <option value="500K - 1M">500K - 1M</option>
                <option value="1M+">1M+</option>
              </select>
            </div>

            {/* Collaboration Interests */}
            <div style={{ marginBottom: "32px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "8px", color: "#1a1a1a" }}>
                What kind of collaborations are you interested in? <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <textarea
                value={collaborationInterests}
                onChange={(e) => setCollaborationInterests(e.target.value.slice(0, 300))}
                placeholder="Brand partnerships, product reviews, event invites, travel collaborations and long-term campaigns."
                style={{
                  width: "100%",
                  minHeight: "80px",
                  padding: "12px 14px",
                  border: "1px solid #e9e5ff",
                  borderRadius: "8px",
                  fontSize: "13px",
                  background: "white",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                  resize: "vertical",
                }}
              />
              <p style={{ fontSize: "12px", color: "#999", marginTop: "6px", textAlign: "right" }}>
                {collaborationInterests.length}/300
              </p>
            </div>

            {/* Portfolio */}
            <div>
              <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "12px", color: "#1a1a1a" }}>
                Portfolio / Sample Work
                <span style={{ fontSize: "12px", color: "#666", fontWeight: "400", marginLeft: "8px" }}>
                  (Add links to your portfolio items - up to 5 links)
                </span>
              </label>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "12px" }}>
                {portfolioLinks.map((link, i) => (
                  <div key={i} style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
                    <div style={{ display: "flex", alignItems: "center", paddingTop: "10px", color: "#999", fontSize: "12px", fontWeight: "600", minWidth: "40px" }}>
                      {i + 1}.
                    </div>
                    <div style={{ flex: 1 }}>
                      <input
                        type="url"
                        value={link}
                        onChange={(e) => handlePortfolioLinkChange(i, e.target.value)}
                        placeholder={`Paste link (Instagram, YouTube, website, blog, portfolio, etc.)`}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          border: link ? "1px solid #6366f1" : "1px solid #e9e5ff",
                          borderRadius: "8px",
                          fontSize: "13px",
                          background: link ? "#f0f9ff" : "white",
                          boxSizing: "border-box",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = "#6366f1";
                          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(99, 102, 241, 0.1)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.boxShadow = "none";
                        }}
                      />
                      {link && (
                        <div style={{ fontSize: "11px", color: "#6366f1", marginTop: "4px" }}>
                          ✓ Link added
                        </div>
                      )}
                    </div>
                    {link && (
                      <button
                        onClick={() => handlePortfolioLinkChange(i, "")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#ff6b6b",
                          cursor: "pointer",
                          fontSize: "18px",
                          padding: "4px 8px",
                          marginTop: "2px",
                        }}
                        title="Clear link"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ background: "#f0f9ff", border: "1px solid #bfdbfe", borderRadius: "8px", padding: "12px", marginTop: "12px" }}>
                <p style={{ fontSize: "12px", color: "#1e40af", margin: "0" }}>
                  💡 You can always edit these links later. All {portfolioLinks.length} fields are available to fill anytime.
                </p>
              </div>
              <p style={{ fontSize: "12px", color: "#999", marginTop: "8px" }}>
                Added: {portfolioLinks.filter(l => l.trim()).length} of 5 links
              </p>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="influencer-setup-footer" style={{ marginTop: "48px", display: "flex", justifyContent: "center" }}>
          <button
            onClick={handleSaveProfile}
            style={{
              padding: "14px 48px",
              background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: "pointer",
              width: "100%",
              maxWidth: "400px",
            }}
          >
            Save & Continue →
          </button>
        </div>
      </div>
    </div>
  );
}
