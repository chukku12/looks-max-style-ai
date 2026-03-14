
ALTER TABLE public.profiles
ADD COLUMN body_shape text,
ADD COLUMN body_description text,
ADD COLUMN shoulder_width text,
ADD COLUMN waist_proportion text,
ADD COLUMN height_estimate text,
ADD COLUMN skin_undertone text,
ADD COLUMN skin_description text,
ADD COLUMN seasonal_palette text,
ADD COLUMN face_shape text,
ADD COLUMN best_colors jsonb,
ADD COLUMN avoid_colors jsonb,
ADD COLUMN best_styles jsonb,
ADD COLUMN avoid_styles jsonb;
