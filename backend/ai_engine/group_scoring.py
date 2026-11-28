"""
Group consensus scoring for the Quick Pick feature.

Finds restaurants that work well for multiple users by calculating
average scores and identifying which members match for each restaurant.
"""
from collections import defaultdict
from accounts.models import CustomUser
from restaurants.models import Restaurant
from .scoring import QuickPickScorer


class GroupQuickPickScorer:
    """
    Finds restaurants with highest group consensus.

    Scores each restaurant for each group member and calculates:
    - Average consensus score
    - Which members would love it (high individual scores)
    - Member-by-member match details
    """

    CONSENSUS_THRESHOLD = 0.65  # Score >= this means "would love it"

    def __init__(self, user_ids, user_lat, user_lng):
        """
        Initialize the group scorer.

        Args:
            user_ids: List of user IDs in the group
            user_lat: Group's latitude (e.g., meeting point)
            user_lng: Group's longitude
        """
        self.user_ids = user_ids
        self.user_lat = user_lat
        self.user_lng = user_lng
        self.users = CustomUser.objects.filter(id__in=user_ids)
        self.scorers = {
            user.id: QuickPickScorer(user, user_lat, user_lng)
            for user in self.users
        }

    def score_restaurant(self, restaurant):
        """
        Score a restaurant for the group.

        Returns:
            dict with keys:
                - consensus_score: Average score across group (0-1)
                - member_matches: List of dicts with user match info
                - match_explanation: Human-readable explanation
        """
        member_scores = {}
        loves_count = 0

        # Score restaurant for each member
        for user_id, scorer in self.scorers.items():
            scoring_result = scorer.score_restaurant(restaurant)
            score = scoring_result['score']
            member_scores[user_id] = score

            # Count members who would love it
            if score >= self.CONSENSUS_THRESHOLD:
                loves_count += 1

        # Calculate consensus score (average)
        consensus_score = sum(member_scores.values()) / len(member_scores) if member_scores else 0

        # Build member matches list
        member_matches = []
        for user_id, score in member_scores.items():
            user = self.users.get(id=user_id)
            would_love = score >= self.CONSENSUS_THRESHOLD
            member_matches.append({
                'user_id': user_id,
                'user_name': user.get_full_name() or user.email,
                'score': score,
                'would_love': would_love,
            })

        # Generate explanation
        explanation = self._generate_explanation(
            restaurant, member_matches, consensus_score
        )

        return {
            'consensus_score': consensus_score,
            'member_matches': member_matches,
            'match_explanation': explanation,
        }

    def _generate_explanation(self, restaurant, member_matches, consensus_score):
        """
        Generate a human-readable group consensus explanation.

        Returns:
            String like "3/4 members would love this • Good overall match"
        """
        loves_count = sum(1 for m in member_matches if m['would_love'])
        total_members = len(member_matches)

        parts = []

        # Add member consensus info
        if loves_count == total_members:
            parts.append(f"All {total_members} members love it!")
        elif loves_count == 0:
            parts.append(f"Mixed interest from {total_members} members")
        else:
            parts.append(f"{loves_count}/{total_members} members would love this")

        # Add consensus quality assessment
        if consensus_score >= 0.8:
            parts.append("Excellent group match")
        elif consensus_score >= 0.65:
            parts.append("Good overall match")
        elif consensus_score >= 0.5:
            parts.append("Decent compromise")
        else:
            parts.append("Limited appeal")

        return " • ".join(parts)
